// Blanket Run API.
//   GET  /blankets            public board: points, bundles, asks, totals
//   POST /blankets/give       public { point, item, size, key }, returns a private code
//   GET  /blankets/given      public ?code=, where that bundle is now
//   GET  /blankets/run        volunteer: my bundle and what is waiting
//   POST /blankets/claim      volunteer { point, bundle }
//   POST /blankets/pickup     volunteer { found? }, the count really there
//   POST /blankets/deliver    volunteer
//   POST /blankets/return     volunteer
//   GET  /blankets/ask        caretaker: this shelter's asks and arrivals
//   POST /blankets/ask        caretaker { item, asked }
// A claim is one transaction, so two volunteers never hold the same bundle.

import { randomUUID } from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { GeoRoutesClient } from "@aws-sdk/client-geo-routes";
import { DynamoDBDocumentClient, GetCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { z } from "zod";
import { nightOf, roundPoint } from "../../shared/geo";
import { keys } from "../../shared/keys";
import {
  BLANKET_ITEMS,
  boardTotals,
  CLAIM_HOLD_MS,
  DEMO_CLAIM_HOLD_MS,
  DEMO_VOLUNTEER_NAMES,
  honours,
  MAX_ASK,
  MAX_GIFT,
  type Bundle,
} from "../../shared/blankets";
import { groupsOf } from "../pin/handler";
import { underRateLimit } from "../public/handler";
import { routeMatrixDrive } from "../plan/handler";
import {
  claim,
  deliver,
  getBundle,
  getRun,
  give,
  listBundles,
  listNeeds,
  listPoints,
  pickup,
  Refused,
  releaseExpired,
  returned,
  setAsk,
  tracked,
  type Deps,
} from "./store";

// Every write is safe to send twice. A claim, a pickup, a drop and a return
// each change state under a condition on the bundle's status and claim id,
// so a repeat finds the work done and is answered as a success. A gift
// carries a key from the phone. An ask sets a number, it does not add to one.

export interface BlanketEvent {
  rawPath: string;
  body?: string | null;
  queryStringParameters?: Record<string, string | undefined> | null;
  requestContext: {
    http: { method: string; sourceIp?: string };
    authorizer?: { jwt?: { claims?: Record<string, unknown> } };
  };
}

const json = (statusCode: number, body: unknown) => ({
  statusCode,
  headers: { "content-type": "application/json", "cache-control": "no-store" },
  body: JSON.stringify(body),
});

const claimInput = z.object({
  point: z.string().min(1).max(40),
  bundle: z.string().min(1).max(40),
});
const giveInput = z.object({
  point: z.string().min(1).max(40),
  item: z.enum(BLANKET_ITEMS),
  size: z.number().int().min(1).max(MAX_GIFT),
  // One random key per gift, made on the phone, so a retry is not a second gift.
  key: z
    .string()
    .regex(/^[\w-]{16,64}$/)
    .optional(),
});
const pickupInput = z.object({ found: z.number().int().min(0).max(MAX_ASK).optional() });
const askInput = z.object({
  item: z.enum(BLANKET_ITEMS),
  asked: z.number().int().min(0).max(MAX_ASK),
});

// What anyone may see of a bundle. Never who holds it.
const publicBundle = (b: Bundle) => ({
  id: b.id,
  item: b.item,
  size: b.size,
  status: b.status,
  tag: b.tag ?? "SIMULATED",
  dropName: b.status === "CLAIMED" || b.status === "PICKED_UP" ? (b.dropName ?? null) : null,
});

// Blankets handed out on the street tonight, counted from refused stops.
async function handedOut(deps: Deps, night: string) {
  const run = (
    await deps.ddb.send(new GetCommand({ TableName: deps.table, Key: keys.nightRun(night) }))
  ).Item as { runId?: string } | undefined;
  if (!run?.runId) return 0;
  const out = await deps.ddb.send(
    new QueryCommand({
      TableName: deps.table,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :p)",
      ExpressionAttributeValues: { ":pk": `NIGHT#${night}`, ":p": "VAN#" },
    }),
  );
  return ((out.Items ?? []) as { type?: string; runId?: string; state?: string; people?: number }[])
    .filter((i) => i.type === "Stop" && i.runId === run.runId && i.state === "refused")
    .reduce((sum, s) => sum + (s.people ?? 0), 0);
}

// stock is false for the public board. How much waits at each street corner
// is shown only to a signed in volunteer, who needs it to pick a bundle.
export async function board(deps: Deps, night: string, stock = true) {
  await releaseExpired(deps, night);
  const [points, bundles, needs, street] = await Promise.all([
    listPoints(deps),
    listBundles(deps),
    listNeeds(deps, night),
    handedOut(deps, night),
  ]);
  const board = honours(bundles);
  const pointName = new Map(points.map((p) => [p.id, p]));
  return {
    night,
    // Who carried the most, and where the most was given. No real names.
    honours: {
      carriers: board.carriers.slice(0, 10).map((c, i) => ({
        // The account id stays on the server and cannot be rebuilt from
        // this. A ready made account shows its made up demo name, anyone
        // else only their place on the board.
        number: i + 1,
        name: DEMO_VOLUNTEER_NAMES[c.id] ?? null,
        bundles: c.bundles,
        items: c.items,
      })),
      gifts: board.gifts.slice(0, 10).map((g) => ({
        point: pointName.get(g.id)?.name ?? g.id,
        pointHi: (pointName.get(g.id) as { nameHi?: string } | undefined)?.nameHi ?? null,
        bundles: g.bundles,
        items: g.items,
      })),
      // Seeded accounts carry seeded stock in the demo.
      tag: "SIMULATED" as const,
    },
    totals: boardTotals(bundles, night),
    handedOut: { blankets: street, tag: "LIVE" as const },
    points: points
      .map((p) => ({
        id: p.id,
        name: p.name,
        nameHi: (p as { nameHi?: string }).nameHi ?? p.name,
        landmark: p.landmark,
        ...roundPoint(p),
        tag: p.tag,
        ...(stock
          ? {
              bundles: bundles
                .filter(
                  (b) => b.point === p.id && b.status !== "DELIVERED" && b.status !== "MISSING",
                )
                .sort((a, b) => a.id.localeCompare(b.id))
                .map(publicBundle),
            }
          : {}),
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    needs: needs
      .filter((n) => n.asked > 0 || n.received > 0)
      .map((n) => ({
        code: n.code,
        name: n.name,
        item: n.item,
        asked: n.asked,
        received: n.received,
        onTheWay: n.incoming,
        // A shelter is a public place, so its spot is shown for the map link.
        lat: n.lat,
        lng: n.lng,
        // The collection point closest to this shelter, so a donor who
        // picks the shelter is sent to the right place to leave a gift.
        point:
          [...points].sort(
            (a, b) =>
              Math.hypot(a.lat - n.lat, a.lng - n.lng) - Math.hypot(b.lat - n.lat, b.lng - n.lng),
          )[0]?.id ?? null,
        tag: (n as { tag?: string }).tag ?? "LIVE",
      }))
      .sort(
        (a, b) => b.asked - b.received - (a.asked - a.received) || a.name.localeCompare(b.name),
      ),
  };
}

// The volunteer's own bundle, plus the board they pick from.
async function volunteerRun(deps: Deps, night: string, user: string) {
  const all = await board(deps, night);
  const run = await getRun(deps, user);
  const b = run ? await getBundle(deps, run.point, run.bundle) : undefined;
  const point = all.points.find((p) => p.id === run?.point);
  return {
    ...all,
    mine:
      run && b && b.claimId === run.claimId
        ? {
            point: { id: run.point, name: point?.name ?? "", landmark: point?.landmark ?? "" },
            bundle: b.id,
            item: b.item,
            size: b.size,
            status: b.status,
            dropName: b.dropName ?? null,
            dropMinutes: (b as { dropMinutes?: number }).dropMinutes ?? null,
            dropChanged: b.dropChanged === true,
            holdUntil: b.holdUntil ?? null,
          }
        : null,
  };
}

async function shelterOf(deps: Deps, user: string) {
  const owner = (
    await deps.ddb.send(new GetCommand({ TableName: deps.table, Key: keys.user(user) }))
  ).Item as { shelter?: string } | undefined;
  if (!owner?.shelter) return null;
  const s = (
    await deps.ddb.send(new GetCommand({ TableName: deps.table, Key: keys.shelter(owner.shelter) }))
  ).Item as { code: string; name: string; lat: number | null; lng: number | null } | undefined;
  if (!s || s.lat === null || s.lng === null) return null;
  return { code: s.code, name: s.name, lat: s.lat, lng: s.lng };
}

async function shelterAsk(deps: Deps, night: string, code: string) {
  const [needs, bundles] = await Promise.all([listNeeds(deps, night), listBundles(deps)]);
  return {
    night,
    asks: BLANKET_ITEMS.map((item) => {
      const n = needs.find((x) => x.code === code && x.item === item);
      return { item, asked: n?.asked ?? 0, received: n?.received ?? 0, onTheWay: n?.incoming ?? 0 };
    }),
    onTheWay: bundles
      .filter((b) => b.drop === code && (b.status === "CLAIMED" || b.status === "PICKED_UP"))
      .map(publicBundle),
  };
}

const WHY: Record<Refused["reason"], number> = {
  claimed: 409,
  busy: 409,
  no_need: 409,
  not_yours: 409,
  gone: 404,
};

export async function route(deps: Deps, event: BlanketEvent) {
  const method = event.requestContext.http.method;
  const path = event.rawPath.replace(/\/$/, "");
  const night = nightOf(deps.now());
  if (path === "/blankets") {
    return method === "GET"
      ? json(200, await board(deps, night, false))
      : json(405, { error: "method" });
  }

  if (path === "/blankets/given" && method === "GET") {
    const code = event.queryStringParameters?.code ?? "";
    const found = /^[\w-]{8,64}$/.test(code) ? await tracked(deps, code) : null;
    return found ? json(200, found) : json(404, { error: "not found" });
  }
  if (path === "/blankets/give" && method === "POST") {
    let raw: unknown;
    try {
      raw = JSON.parse(event.body ?? "");
    } catch {
      return json(400, { error: "invalid" });
    }
    const parsed = giveInput.safeParse(raw);
    if (!parsed.success) return json(400, { error: "invalid" });
    if (!(await underRateLimit(deps, event.requestContext.http.sourceIp ?? "unknown"))) {
      return json(429, { error: "rate" });
    }
    try {
      const { point, item, size, key } = parsed.data;
      const out = await give(deps, point, item, size, key);
      return json(201, { code: out.track });
    } catch (e) {
      if (e instanceof Refused) return json(404, { error: e.reason });
      throw e;
    }
  }

  const claims = event.requestContext.authorizer?.jwt?.claims;
  const user = (claims?.username ?? claims?.["cognito:username"]) as string | undefined;
  if (!claims || !user) return json(401, { error: "sign in" });
  const groups = groupsOf(claims);
  let body: unknown = null;
  if (method === "POST") {
    try {
      body = JSON.parse(event.body ?? "null");
    } catch {
      return json(400, { error: "invalid" });
    }
  }

  try {
    if (path === "/blankets/ask") {
      if (!groups.includes("caretaker")) return json(403, { error: "role" });
      const shelter = await shelterOf(deps, user);
      if (!shelter) return json(404, { error: "no shelter" });
      if (method === "POST") {
        const parsed = askInput.safeParse(body);
        if (!parsed.success) return json(400, { error: "invalid" });
        const moved = await setAsk(deps, night, shelter, parsed.data.item, parsed.data.asked);
        return json(200, { ...(await shelterAsk(deps, night, shelter.code)), moved: moved.length });
      }
      return json(200, await shelterAsk(deps, night, shelter.code));
    }

    if (!groups.includes("volunteer")) return json(403, { error: "role" });
    if (path === "/blankets/run" && method === "GET") {
      return json(200, await volunteerRun(deps, night, user));
    }
    if (method !== "POST") return json(405, { error: "method" });
    if (path === "/blankets/claim") {
      const parsed = claimInput.safeParse(body);
      if (!parsed.success) return json(400, { error: "invalid" });
      await releaseExpired(deps, night);
      await claim(deps, night, user, parsed.data.point, parsed.data.bundle);
    } else if (path === "/blankets/pickup") {
      const parsed = pickupInput.safeParse(body ?? {});
      if (!parsed.success) return json(400, { error: "invalid" });
      await pickup(deps, night, user, parsed.data.found);
    } else if (path === "/blankets/deliver") await deliver(deps, night, user);
    else if (path === "/blankets/return") await returned(deps, user);
    else return json(404, { error: "not found" });
    return json(200, await volunteerRun(deps, night, user));
  } catch (e) {
    // Idempotent: a repeat of a drop or a return that already saved finds no
    // run left. It gets the same view back and nothing is counted twice.
    const finished =
      e instanceof Refused &&
      e.reason === "not_yours" &&
      (path === "/blankets/deliver" || path === "/blankets/return") &&
      !(await getRun(deps, user));
    if (finished) return json(200, await volunteerRun(deps, night, user));
    if (e instanceof Refused) return json(WHY[e.reason], { error: e.reason });
    throw e;
  }
}

export function defaultDeps(table = process.env.TABLE_NAME): Deps {
  if (!table) throw new Error("TABLE_NAME is not set");
  return {
    ddb: DynamoDBDocumentClient.from(new DynamoDBClient({ region: "ap-south-1" })),
    table,
    now: () => new Date(),
    drive: routeMatrixDrive(new GeoRoutesClient({ region: "ap-south-1" })),
    // BLANKET_DEMO=true shortens the hold to seconds for the demo.
    holdMs: process.env.BLANKET_DEMO === "true" ? DEMO_CLAIM_HOLD_MS : CLAIM_HOLD_MS,
    newId: () => randomUUID(),
  };
}

export const handler = async (event: BlanketEvent) => route(defaultDeps(), event);
