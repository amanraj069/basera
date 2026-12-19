// Reads and writes for Blanket Run. Every state change is one conditional
// write or one transaction, so two people can never both win.

import {
  GetCommand,
  PutCommand,
  QueryCommand,
  TransactWriteCommand,
  UpdateCommand,
  type DynamoDBDocumentClient,
} from "@aws-sdk/lib-dynamodb";
import { createHash } from "node:crypto";
import { keys, type Key } from "../../shared/keys";
import type { Point } from "../../shared/geo";
import {
  newestFirst,
  pickDrop,
  type BlanketItem,
  type Bundle,
  type Need,
} from "../../shared/blankets";

export type DriveTimes = (origin: Point, destinations: Point[]) => Promise<(number | null)[]>;

export interface Deps {
  ddb: Pick<DynamoDBDocumentClient, "send">;
  table: string;
  now: () => Date;
  drive: DriveTimes;
  holdMs: number;
  newId: () => string;
}

export interface CollectionPoint extends Point {
  id: string;
  name: string;
  landmark: string;
  tag: "SIMULATED";
}

// Why a tap did not go through.
export class Refused extends Error {
  constructor(public reason: "claimed" | "busy" | "no_need" | "not_yours" | "gone") {
    super(reason);
  }
}

// True only when a condition on one of the writes failed, which means
// someone else got there first. Throttling and bad requests are real errors
// and are thrown on, so they are never shown to the user as a lost race.
const lost = (e: unknown) => {
  const err = e as { name?: string; CancellationReasons?: { Code?: string }[] };
  if (err.name === "ConditionalCheckFailedException") return true;
  if (err.name !== "TransactionCanceledException") return false;
  return (err.CancellationReasons ?? []).some((r) => r.Code === "ConditionalCheckFailed");
};

// A claimed bundle belongs to the ask of the night it was claimed on, even
// when it is picked up, delivered or released after the date has changed.
const askNight = (b: Bundle, night: string) => b.claimNight ?? night;

// Two transactions that touch the same item at the same moment can cancel
// each other with no check having failed. That is not an answer, so try
// again. Every check runs again on each try.
const clashed = (e: unknown) => {
  const err = e as { name?: string; CancellationReasons?: { Code?: string }[] };
  if (err.name === "TransactionConflictException") return true;
  const codes = (err.CancellationReasons ?? []).map((r) => r.Code);
  return (
    err.name === "TransactionCanceledException" &&
    codes.includes("TransactionConflict") &&
    !codes.includes("ConditionalCheckFailed")
  );
};
async function transact(deps: Deps, command: TransactWriteCommand) {
  for (let tries = 0; ; tries++) {
    try {
      return await deps.ddb.send(command);
    } catch (e) {
      if (!clashed(e) || tries >= 4) throw e;
      await new Promise((r) => setTimeout(r, 40 * (tries + 1)));
    }
  }
}

async function get<T>(deps: Deps, key: Key) {
  return (await deps.ddb.send(new GetCommand({ TableName: deps.table, Key: key }))).Item as
    T | undefined;
}

async function query<T>(deps: Deps, pk: string, prefix: string) {
  const out = await deps.ddb.send(
    new QueryCommand({
      TableName: deps.table,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :p)",
      ExpressionAttributeValues: { ":pk": pk, ":p": prefix },
    }),
  );
  return (out.Items ?? []) as T[];
}

export const listPoints = (deps: Deps) => query<CollectionPoint>(deps, "BLANKETS", "POINT#");
export const listBundles = (deps: Deps) => query<Bundle>(deps, "BLANKETS", "BUNDLE#");
export const listNeeds = (deps: Deps, night: string) =>
  query<Need>(deps, `BLANKETS#${night}`, "NEED#");
export const getBundle = (deps: Deps, point: string, id: string) =>
  get<Bundle>(deps, keys.bundle(point, id));
export const getNeed = (deps: Deps, night: string, code: string, item: BlanketItem) =>
  get<Need>(deps, keys.need(night, code, item));

export interface Run {
  point: string;
  bundle: string;
  claimId: string;
}
export const getRun = (deps: Deps, user: string) => get<Run>(deps, keys.volunteerRun(user));

// Shelters that still have room for this bundle, with the drive from origin.
async function dropFor(deps: Deps, night: string, origin: Point, b: Bundle, skip?: string) {
  const needs = (await listNeeds(deps, night)).filter(
    (n) => n.item === b.item && n.code !== skip && n.room >= b.size,
  );
  if (needs.length === 0) return null;
  return pickDrop(needs, await deps.drive(origin, needs), b.size);
}

// Moves one bundle from AVAILABLE to CLAIMED for one volunteer. The bundle,
// the shelter's room and the volunteer's single run change together.
export async function claim(deps: Deps, night: string, user: string, point: string, id: string) {
  const held = await getRun(deps, user);
  if (held) {
    // Idempotent: a repeated tap, or a retry after a lost reply, on the bundle
    // this volunteer already holds is answered as the same success.
    if (held.point !== point || held.bundle !== id) throw new Refused("busy");
    const mineNow = await getBundle(deps, point, id);
    if (mineNow?.claimId === held.claimId && mineNow.drop) {
      return { claimId: held.claimId, drop: mineNow.drop };
    }
    throw new Refused("busy");
  }
  const [b, at] = await Promise.all([
    getBundle(deps, point, id),
    get<CollectionPoint>(deps, keys.point(point)),
  ]);
  if (!b || !at) throw new Refused("gone");
  if (b.status !== "AVAILABLE") throw new Refused("claimed");
  const drop = await dropFor(deps, night, at, b);
  if (!drop) throw new Refused("no_need");

  const now = deps.now();
  const claimId = deps.newId();
  try {
    await transact(
      deps,
      new TransactWriteCommand({
        TransactItems: [
          {
            Update: {
              TableName: deps.table,
              Key: keys.bundle(point, id),
              ConditionExpression: "#s = :open",
              UpdateExpression:
                "SET #s = :claimed, claimId = :id, volunteer = :u, #drop = :d, dropName = :dn, dropMinutes = :m, claimedAt = :at, holdUntil = :x, claimNight = :cn",
              ExpressionAttributeNames: { "#s": "status", "#drop": "drop" },
              ExpressionAttributeValues: {
                ":open": "AVAILABLE",
                ":claimed": "CLAIMED",
                ":id": claimId,
                ":u": user,
                ":d": drop.code,
                ":dn": drop.name,
                ":m": Math.round(drop.minutes / 60),
                ":at": now.toISOString(),
                ":x": new Date(now.getTime() + deps.holdMs).toISOString(),
                ":cn": night,
              },
            },
          },
          {
            Update: {
              TableName: deps.table,
              Key: keys.need(night, drop.code, b.item),
              ConditionExpression: "room >= :n",
              UpdateExpression: "SET incoming = incoming + :n, room = room - :n",
              ExpressionAttributeValues: { ":n": b.size },
            },
          },
          {
            Put: {
              TableName: deps.table,
              Item: {
                ...keys.volunteerRun(user),
                type: "VolunteerRun",
                point,
                bundle: id,
                claimId,
              },
              ConditionExpression: "attribute_not_exists(PK)",
            },
          },
        ],
      }),
    );
  } catch (e) {
    if (!lost(e)) throw e;
    // Say which check failed, so the screen can explain it.
    const again = await getBundle(deps, point, id);
    if (again?.status !== "AVAILABLE") throw new Refused("claimed");
    if (await getRun(deps, user)) throw new Refused("busy");
    throw new Refused("no_need");
  }
  return { claimId, drop: drop.code };
}

const CLEAR =
  "REMOVE claimId, volunteer, #drop, dropName, dropMinutes, dropChanged, claimedAt, holdUntil, claimNight";

async function mine(deps: Deps, user: string) {
  const run = await getRun(deps, user);
  if (!run) throw new Refused("not_yours");
  const b = await getBundle(deps, run.point, run.bundle);
  if (!b || b.claimId !== run.claimId) throw new Refused("not_yours");
  return { run, b };
}

// The volunteer is at the point and says how many are really there. A
// smaller count shrinks the bundle and frees the difference at the shelter.
// None there marks the bundle missing and ends the run.
export async function pickup(deps: Deps, night: string, user: string, found?: number) {
  const { run, b } = await mine(deps, user);
  // Idempotent: a repeat after the pickup already saved changes nothing.
  if (b.status === "PICKED_UP") return { found: b.size };
  if (b.status !== "CLAIMED" || !b.drop) throw new Refused("not_yours");
  const real = Math.min(found ?? b.size, b.size);
  const short = b.size - real;
  const bundle = keys.bundle(run.point, run.bundle);
  const freeRoom = {
    Update: {
      TableName: deps.table,
      Key: keys.need(askNight(b, night), b.drop, b.item),
      UpdateExpression: "SET incoming = incoming - :n, room = room + :n",
      ExpressionAttributeValues: { ":n": short },
    },
  };
  const held = { ":claimed": "CLAIMED", ":id": run.claimId };
  try {
    if (real === 0) {
      await transact(
        deps,
        new TransactWriteCommand({
          TransactItems: [
            {
              Update: {
                TableName: deps.table,
                Key: bundle,
                ConditionExpression: "#s = :claimed AND claimId = :id",
                UpdateExpression: `SET #s = :missing ${CLEAR}`,
                ExpressionAttributeNames: { "#s": "status", "#drop": "drop" },
                ExpressionAttributeValues: { ...held, ":missing": "MISSING" },
              },
            },
            freeRoom,
            { Delete: { TableName: deps.table, Key: keys.volunteerRun(user) } },
          ],
        }),
      );
      return { found: 0 };
    }
    const take = {
      Update: {
        TableName: deps.table,
        Key: bundle,
        ConditionExpression: "#s = :claimed AND claimId = :id",
        UpdateExpression: "SET #s = :picked, #size = :real REMOVE holdUntil",
        ExpressionAttributeNames: { "#s": "status", "#size": "size" },
        ExpressionAttributeValues: { ...held, ":picked": "PICKED_UP", ":real": real },
      },
    };
    await transact(
      deps,
      new TransactWriteCommand({ TransactItems: short > 0 ? [take, freeRoom] : [take] }),
    );
    return { found: real };
  } catch (e) {
    if (lost(e)) throw new Refused("not_yours");
    throw e;
  }
}

// The drop: the bundle is delivered and the shelter's received count rises
// by its size, in one transaction.
export async function deliver(deps: Deps, night: string, user: string) {
  const { run, b } = await mine(deps, user);
  if (b.status !== "PICKED_UP" || !b.drop) throw new Refused("not_yours");
  try {
    await transact(
      deps,
      new TransactWriteCommand({
        TransactItems: [
          {
            Update: {
              TableName: deps.table,
              Key: keys.bundle(run.point, run.bundle),
              ConditionExpression: "#s = :picked AND claimId = :id",
              UpdateExpression: "SET #s = :done, deliveredNight = :night, deliveredAt = :at",
              ExpressionAttributeNames: { "#s": "status" },
              ExpressionAttributeValues: {
                ":picked": "PICKED_UP",
                ":done": "DELIVERED",
                ":id": run.claimId,
                // Counted with the ask it filled, so received and delivered agree.
                ":night": askNight(b, night),
                ":at": deps.now().toISOString(),
              },
            },
          },
          {
            Update: {
              TableName: deps.table,
              Key: keys.need(askNight(b, night), b.drop, b.item),
              UpdateExpression: "SET incoming = incoming - :n, received = received + :n",
              ExpressionAttributeValues: { ":n": b.size },
            },
          },
          { Delete: { TableName: deps.table, Key: keys.volunteerRun(user) } },
        ],
      }),
    );
  } catch (e) {
    if (lost(e)) throw new Refused("not_yours");
    throw e;
  }
  return { drop: b.drop, dropName: b.dropName, size: b.size, item: b.item };
}

// Puts a claimed bundle back on the table and frees the shelter's room.
// Only if that same claim is still open.
export async function release(deps: Deps, night: string, b: Bundle) {
  if (!b.claimId || !b.drop || !b.volunteer) return false;
  try {
    await transact(
      deps,
      new TransactWriteCommand({
        TransactItems: [
          {
            Update: {
              TableName: deps.table,
              Key: keys.bundle(b.point, b.id),
              ConditionExpression: "#s = :claimed AND claimId = :id",
              UpdateExpression: `SET #s = :open ${CLEAR}`,
              ExpressionAttributeNames: { "#s": "status", "#drop": "drop" },
              ExpressionAttributeValues: {
                ":claimed": "CLAIMED",
                ":open": "AVAILABLE",
                ":id": b.claimId,
              },
            },
          },
          {
            Update: {
              TableName: deps.table,
              Key: keys.need(askNight(b, night), b.drop, b.item),
              UpdateExpression: "SET incoming = incoming - :n, room = room + :n",
              ExpressionAttributeValues: { ":n": b.size },
            },
          },
          { Delete: { TableName: deps.table, Key: keys.volunteerRun(b.volunteer) } },
        ],
      }),
    );
    return true;
  } catch (e) {
    if (lost(e)) return false;
    throw e;
  }
}

// Opens every claim whose hold has run out.
export async function releaseExpired(deps: Deps, night: string) {
  const now = deps.now().toISOString();
  let released = 0;
  for (const b of await listBundles(deps)) {
    if (b.status === "CLAIMED" && b.holdUntil && b.holdUntil < now) {
      if (await release(deps, night, b)) released += 1;
    }
  }
  return released;
}

// The volunteer brought a bundle back that no shelter needed.
export async function returned(deps: Deps, user: string) {
  const { run } = await mine(deps, user);
  try {
    await transact(
      deps,
      new TransactWriteCommand({
        TransactItems: [
          {
            Update: {
              TableName: deps.table,
              Key: keys.bundle(run.point, run.bundle),
              ConditionExpression: "#s = :back AND claimId = :id",
              UpdateExpression: `SET #s = :open ${CLEAR}`,
              ExpressionAttributeNames: { "#s": "status", "#drop": "drop" },
              ExpressionAttributeValues: {
                ":back": "RETURNING",
                ":open": "AVAILABLE",
                ":id": run.claimId,
              },
            },
          },
          { Delete: { TableName: deps.table, Key: keys.volunteerRun(user) } },
        ],
      }),
    );
  } catch (e) {
    if (lost(e)) throw new Refused("not_yours");
    throw e;
  }
}

// Sets one shelter's ask. The first ask creates the item. Later ones move
// room by the change, and only if nobody else changed the ask meanwhile.
export async function setAsk(
  deps: Deps,
  night: string,
  shelter: { code: string; name: string; lat: number; lng: number },
  item: BlanketItem,
  asked: number,
) {
  const key = keys.need(night, shelter.code, item);
  for (let tries = 0; tries < 3; tries++) {
    const cur = await get<Need>(deps, key);
    try {
      if (!cur) {
        await deps.ddb.send(
          new PutCommand({
            TableName: deps.table,
            Item: {
              ...key,
              type: "BlanketNeed",
              night,
              ...shelter,
              item,
              asked,
              received: 0,
              incoming: 0,
              room: asked,
              tag: "LIVE",
              setAt: deps.now().toISOString(),
            },
            ConditionExpression: "attribute_not_exists(PK)",
          }),
        );
      } else {
        await deps.ddb.send(
          new UpdateCommand({
            TableName: deps.table,
            Key: key,
            ConditionExpression: "asked = :old",
            UpdateExpression: "SET asked = :new, room = room + :delta, setAt = :at, #tag = :live",
            ExpressionAttributeNames: { "#tag": "tag" },
            ExpressionAttributeValues: {
              ":old": cur.asked,
              ":new": asked,
              ":delta": asked - cur.asked,
              ":at": deps.now().toISOString(),
              ":live": "LIVE",
            },
          }),
        );
      }
      break;
    } catch (e) {
      if (!lost(e) || tries === 2) throw e;
    }
  }
  return reroute(deps, night, shelter.code, item);
}

// When an ask drops below what is on the way, the newest bundles get a new
// drop at the next nearest shelter with room. With no such shelter, a
// claimed bundle opens again and a picked up one goes back to its point.
export async function reroute(deps: Deps, night: string, code: string, item: BlanketItem) {
  const moved: { bundle: string; to: string | null }[] = [];
  for (let guard = 0; guard < 50; guard++) {
    const need = await getNeed(deps, night, code, item);
    if (!need || need.room >= 0) break;
    const onTheWay = newestFirst(
      (await listBundles(deps)).filter(
        (b) =>
          b.drop === code &&
          b.item === item &&
          (b.status === "CLAIMED" || b.status === "PICKED_UP"),
      ),
    );
    const b = onTheWay[0];
    if (!b) break;
    const at = await get<CollectionPoint>(deps, keys.point(b.point));
    const next = at ? await dropFor(deps, night, at, b, code) : null;
    const freeOld = {
      Update: {
        TableName: deps.table,
        Key: keys.need(night, code, item),
        UpdateExpression: "SET incoming = incoming - :n, room = room + :n",
        ExpressionAttributeValues: { ":n": b.size },
      },
    };
    if (next) {
      try {
        await transact(
          deps,
          new TransactWriteCommand({
            TransactItems: [
              {
                Update: {
                  TableName: deps.table,
                  Key: keys.bundle(b.point, b.id),
                  ConditionExpression: "claimId = :id AND #drop = :old",
                  UpdateExpression:
                    "SET #drop = :d, dropName = :dn, dropMinutes = :m, dropChanged = :yes",
                  ExpressionAttributeNames: { "#drop": "drop" },
                  ExpressionAttributeValues: {
                    ":id": b.claimId,
                    ":old": code,
                    ":d": next.code,
                    ":dn": next.name,
                    ":m": Math.round(next.minutes / 60),
                    ":yes": true,
                  },
                },
              },
              freeOld,
              {
                Update: {
                  TableName: deps.table,
                  Key: keys.need(night, next.code, item),
                  ConditionExpression: "room >= :n",
                  UpdateExpression: "SET incoming = incoming + :n, room = room - :n",
                  ExpressionAttributeValues: { ":n": b.size },
                },
              },
            ],
          }),
        );
        moved.push({ bundle: b.id, to: next.code });
      } catch (e) {
        if (!lost(e)) throw e;
      }
      continue;
    }
    if (b.status === "CLAIMED") {
      if (await release(deps, night, b)) moved.push({ bundle: b.id, to: null });
      continue;
    }
    try {
      await transact(
        deps,
        new TransactWriteCommand({
          TransactItems: [
            {
              Update: {
                TableName: deps.table,
                Key: keys.bundle(b.point, b.id),
                ConditionExpression: "claimId = :id AND #drop = :old",
                UpdateExpression: "SET #s = :back REMOVE #drop, dropName, dropMinutes",
                ExpressionAttributeNames: { "#s": "status", "#drop": "drop" },
                ExpressionAttributeValues: { ":id": b.claimId, ":old": code, ":back": "RETURNING" },
              },
            },
            freeOld,
          ],
        }),
      );
      moved.push({ bundle: b.id, to: null });
    } catch (e) {
      if (!lost(e)) throw e;
    }
  }
  return moved;
}

// A donor leaves a bundle at a collection point. No name, no phone. They
// get a private code to see where it ends up.
export async function give(
  deps: Deps,
  point: string,
  item: BlanketItem,
  size: number,
  key?: string,
): Promise<{ track: string; id: string }> {
  const at = await get<CollectionPoint>(deps, keys.point(point));
  if (!at) throw new Refused("gone");
  // Idempotent: the phone sends one random key per gift. The bundle id and
  // the donor's code both come from that key, so a double tap or a retry
  // writes nothing new and gets the same code back.
  const hash = (salt: string) => createHash("sha256").update(`${salt}:${key}`).digest("hex");
  const id = key ? hash("bundle").slice(0, 10) : deps.newId().slice(0, 8);
  const track = key ? hash("track").slice(0, 32) : deps.newId();
  if (key && (await get(deps, keys.track(track)))) return { track, id };
  try {
    await transact(
      deps,
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: deps.table,
              Item: {
                ...keys.bundle(point, id),
                type: "Bundle",
                point,
                id,
                item,
                size,
                status: "AVAILABLE",
                tag: "LIVE",
                track,
                givenAt: deps.now().toISOString(),
              },
              ConditionExpression: "attribute_not_exists(PK)",
            },
          },
          {
            Put: {
              TableName: deps.table,
              Item: { ...keys.track(track), type: "Track", point, bundle: id },
              ConditionExpression: "attribute_not_exists(PK)",
            },
          },
        ],
      }),
    );
  } catch (e) {
    // Two identical sends raced. The first one wrote it.
    if (!key || !lost(e)) throw e;
  }
  return { track, id };
}

// Where a donor's bundle is now, by their private code.
export async function tracked(deps: Deps, track: string) {
  const ptr = await get<{ point: string; bundle: string }>(deps, keys.track(track));
  if (!ptr) return null;
  const [b, at] = await Promise.all([
    getBundle(deps, ptr.point, ptr.bundle),
    get<CollectionPoint>(deps, keys.point(ptr.point)),
  ]);
  if (!b) return null;
  return {
    item: b.item,
    size: b.size,
    status: b.status,
    pointName: at?.name ?? "",
    dropName: b.dropName ?? null,
    deliveredAt: b.deliveredAt ?? null,
  };
}
