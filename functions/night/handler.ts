// Night API for the role screens. Every route needs a signed in role.
//   GET  /night          officer   tonight's run, vans, stops, shelters, reports (rounded)
//   GET  /night/reports/{id}/photo  officer  a short lived link to a report's photo of the spot
//   POST /night/start    officer   starts a run, or a demo run with short waits
//   POST /night/reports/{id}/delete  officer  removes a report and its photo for good
//   POST /night/cancel   officer   stops a run before approval, and drops its plan
//   GET  /crew/run       crew      the van this crew is on and its stops
//   GET  /shelter/me     caretaker this caretaker's shelter, free beds and arrivals
//   POST /shelter/beds   caretaker sets tonight's free beds, tagged LIVE from then
// Exact pins and notes are not here. The crew gets them from the pin API.
// The officer may open a report's photo, which has every face covered.

import { StartExecutionCommand, StopExecutionCommand, type SFNClient } from "@aws-sdk/client-sfn";
import {
  DeleteCommand,
  GetCommand,
  QueryCommand,
  ScanCommand,
  UpdateCommand,
  type DynamoDBDocumentClient,
} from "@aws-sdk/lib-dynamodb";
import { z } from "zod";
import { distanceKm, nightOf, roundPoint } from "../../shared/geo";
import { keys } from "../../shared/keys";
import { FINAL_STATES, type StopState } from "../../shared/night";
import { groupsOf } from "../pin/handler";

export interface Deps {
  ddb: Pick<DynamoDBDocumentClient, "send">;
  sfn: Pick<SFNClient, "send">;
  table: string;
  stateMachineArn: string;
  now: () => Date;
  // Signs a short lived link to an mp3 in the raw bucket.
  sign?: (key: string) => Promise<string>;
  // Makes a 15 minute link to a report photo. Without it no photo is shown.
  signPhoto?: (key: string) => Promise<string>;
  // Deletes a report photo from the bucket.
  deletePhoto?: (key: string) => Promise<void>;
}

export interface NightEvent {
  rawPath: string;
  body?: string | null;
  requestContext: {
    http: { method: string };
    authorizer?: { jwt?: { claims?: Record<string, unknown> } };
  };
}

type Item = Record<string, unknown>;

const json = (statusCode: number, body: unknown) => ({
  statusCode,
  headers: { "content-type": "application/json", "cache-control": "no-store" },
  body: JSON.stringify(body),
});

// Fields of a stop any signed in role may see. Never the exact pin or note.
const STOP_FIELDS = [
  "van",
  "stop",
  "revisit",
  "state",
  "people",
  "lat",
  "lng",
  "zone",
  "crew",
  "shelter",
  "refusalReason",
  "escalatedBecause",
  "history",
  "awaitKey",
  "awaitKind",
  "awaitDeadline",
  "tag",
  "tries",
] as const;

const pick = (i: Item, fields: readonly string[]) =>
  Object.fromEntries(fields.filter((f) => f in i).map((f) => [f, i[f]]));

async function nightItems(deps: Deps, night: string): Promise<Item[]> {
  const items: Item[] = [];
  let start: Item | undefined;
  do {
    const out = await deps.ddb.send(
      new QueryCommand({
        TableName: deps.table,
        KeyConditionExpression: "PK = :pk",
        ExpressionAttributeValues: { ":pk": `NIGHT#${night}` },
        ExclusiveStartKey: start,
      }),
    );
    items.push(...(out.Items ?? []));
    start = out.LastEvaluatedKey;
  } while (start);
  return items;
}

function runOf(meta: Item | undefined) {
  if (!meta?.planState) return null;
  return pick(meta, [
    "runId",
    "demo",
    "planState",
    "planSeverity",
    "planSeverityTag",
    "plannedAt",
    "approvedAt",
    "cancelledAt",
    "awaitKey",
    "awaitKind",
    "awaitDeadline",
    "outcome",
    "outcomeTag",
  ]);
}

const coldCheckOf = (meta: Item | undefined) =>
  meta?.coldCheck ? { ...(meta.coldCheck as Item), severity: meta.severity } : null;

async function shelterMarkers(deps: Deps, night: string) {
  const all: Item[] = [];
  let start: Item | undefined;
  do {
    const out = await deps.ddb.send(
      new ScanCommand({
        TableName: deps.table,
        FilterExpression: "(#type = :s) OR (#type = :b AND #date = :d)",
        ExpressionAttributeNames: { "#type": "type", "#date": "date" },
        ExpressionAttributeValues: { ":s": "Shelter", ":b": "FreeBeds", ":d": night },
        ExclusiveStartKey: start,
      }),
    );
    all.push(...(out.Items ?? []));
    start = out.LastEvaluatedKey;
  } while (start);
  const beds = new Map(all.filter((i) => i.type === "FreeBeds").map((b) => [b.code, b]));
  return all
    .filter((s) => s.type === "Shelter" && typeof s.lat === "number")
    .map((s) => ({
      code: s.code,
      name: s.name,
      zone: s.zone,
      purpose: s.purpose ?? null,
      lat: s.lat,
      lng: s.lng,
      freeBeds: beds.get(s.code)?.freeBeds ?? null,
      freeBedsTag: beds.get(s.code)?.tag ?? "ESTIMATE",
    }));
}

async function officerNight(deps: Deps, night: string) {
  const items = await nightItems(deps, night);
  const meta = items.find((i) => i.SK === "META");
  const runId = meta?.runId;
  const stops = items
    .filter((i) => i.type === "Stop" && (!runId || i.runId === runId))
    .map((i) => pick(i, STOP_FIELDS));
  const vans = items
    .filter((i) => i.type === "Van" && (!runId || i.runId === runId))
    .map((i) =>
      pick(i, [
        "van",
        "crew",
        "state",
        "stops",
        "awaitKey",
        "awaitKind",
        "awaitDeadline",
        "route",
        "tag",
      ]),
    );
  const shelters = await shelterMarkers(deps, night);
  // The area is named after the nearest shelter to the rounded spot, so the
  // officer reads a place name. It is worked out from the rounded point
  // only, and the exact pin plays no part in it.
  const areaOf = (p: { lat: number; lng: number }): string | null => {
    let best: { name: string; km: number } | null = null;
    for (const s of shelters) {
      const km = distanceKm(p, { lat: s.lat as number, lng: s.lng as number });
      if (!best || km < best.km) best = { name: s.name as string, km };
    }
    return best ? best.name : null;
  };
  const reports = items
    .filter((i) => i.type === "Report")
    .map((r) => ({
      ...roundPoint({ lat: r.lat as number, lng: r.lng as number }),
      area: areaOf(roundPoint({ lat: r.lat as number, lng: r.lng as number })),
      id: r.id as string,
      people: r.people,
      tag: r.tag ?? "LIVE",
      planned: Boolean(r.plannedIn),
      // When it came in, the landmark note and whether it has a photo. The
      // officer reads the note to judge the report. The exact pin stays with
      // the assigned crew. The photo opens through its own route.
      at: (r.createdAt as string | undefined) ?? null,
      hasNote: Boolean(r.note),
      note: (r.note as string | undefined) || null,
      hasPhoto: Boolean(r.photoKey),
    }))
    .sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""));
  const hotspots = items
    .filter((i) => i.type === "Hotspot")
    .map((h) => pick(h, ["zone", "reason", "refusals", "people", "tag"]));
  return {
    night,
    run: runOf(meta),
    coldCheck: coldCheckOf(meta),
    vans,
    stops,
    reports,
    hotspots,
    shelters,
  };
}

// The crew's briefing with a link to its audio. Only the van's own crew gets it.
async function briefingOf(deps: Deps, van: Item | undefined) {
  const b = van?.briefing as (Item & { audioKey?: string }) | undefined;
  if (!b) return null;
  const { audioKey, problems, ...rest } = b;
  void problems;
  return {
    ...rest,
    audioUrl: audioKey && deps.sign ? await deps.sign(audioKey) : null,
  };
}

async function crewRun(deps: Deps, night: string, username: string) {
  const items = await nightItems(deps, night);
  const meta = items.find((i) => i.SK === "META");
  const runId = meta?.runId;
  // A backup crew can hold two vans. Show the one waiting for its accept
  // first, then the one with stops still open, so neither is missed.
  const mine = items.filter((i) => i.type === "Van" && i.runId === runId && i.crew === username);
  const open = (v: Item) =>
    items.some(
      (i) =>
        i.type === "Stop" &&
        i.runId === runId &&
        i.van === v.van &&
        !FINAL_STATES.includes(i.state as StopState),
    );
  const van = mine.find((v) => v.awaitKind === "accept") ?? mine.find(open) ?? mine[0];
  const stops = van
    ? items
        .filter((i) => i.type === "Stop" && i.runId === runId && i.van === van.van)
        .map((i) => pick(i, STOP_FIELDS))
    : [];
  return {
    night,
    run: runOf(meta),
    coldCheck: coldCheckOf(meta),
    van: van
      ? pick(van, [
          "van",
          "crew",
          "state",
          "stops",
          "awaitKey",
          "awaitKind",
          "awaitDeadline",
          "tag",
        ])
      : null,
    briefing: await briefingOf(deps, van),
    stops,
  };
}

async function shelterOf(deps: Deps, username: string) {
  const user = await deps.ddb.send(
    new GetCommand({ TableName: deps.table, Key: keys.user(username) }),
  );
  return (user.Item?.shelter as string | undefined) ?? null;
}

async function caretakerShelter(deps: Deps, night: string, username: string) {
  const code = await shelterOf(deps, username);
  if (!code) return { night, shelter: null, beds: null, arrivals: [] };
  const [shelter, beds, items] = await Promise.all([
    deps.ddb.send(new GetCommand({ TableName: deps.table, Key: keys.shelter(code) })),
    deps.ddb.send(new GetCommand({ TableName: deps.table, Key: keys.freeBeds(code, night) })),
    nightItems(deps, night),
  ]);
  const runId = items.find((i) => i.SK === "META")?.runId;
  const arrivals = items
    .filter(
      (i) =>
        i.type === "Stop" &&
        i.runId === runId &&
        (i.shelter as { code?: string } | null)?.code === code &&
        ["picked_up", "sheltered"].includes(i.state as string),
    )
    .map((i) => pick(i, STOP_FIELDS));
  const s = shelter.Item ?? {};
  const b = beds.Item;
  return {
    night,
    shelter: { code, name: s.name, capacity: s.capacity ?? null, zone: s.zone ?? null },
    beds: b
      ? {
          freeBeds: b.freeBeds ?? null,
          tag: b.tag,
          setAt: b.setAt ?? null,
          basedOn: b.basedOn ?? null,
        }
      : null,
    arrivals,
  };
}

const bedsInput = z.object({ freeBeds: z.number().int().min(0).max(2000) });

async function setBeds(deps: Deps, night: string, username: string, body: unknown) {
  const parsed = bedsInput.safeParse(body);
  if (!parsed.success) return json(400, { error: "invalid" });
  const code = await shelterOf(deps, username);
  if (!code) return json(403, { error: "no shelter" });
  const at = deps.now().toISOString();
  // The caretaker's number replaces the estimate. No name is stored with it.
  await deps.ddb.send(
    new UpdateCommand({
      TableName: deps.table,
      Key: keys.freeBeds(code, night),
      UpdateExpression:
        "SET #type = :t, code = :c, #date = :d, freeBeds = :n, setFreeBeds = :n, tag = :live, setAt = :at, #method = :m",
      ExpressionAttributeNames: { "#type": "type", "#date": "date", "#method": "method" },
      ExpressionAttributeValues: {
        ":t": "FreeBeds",
        ":c": code,
        ":d": night,
        ":n": parsed.data.freeBeds,
        ":live": "LIVE",
        ":at": at,
        ":m": "set by the caretaker at the shelter",
      },
    }),
  );
  return json(200, { code, freeBeds: parsed.data.freeBeds, tag: "LIVE", setAt: at });
}

const startInput = z
  .object({
    demo: z.boolean(),
    severity: z.enum(["mild", "cold", "severe"]).optional(),
    vans: z.number().int().min(1).max(2).optional(),
    // Demo only: plant a wrong count in the briefing to show the check.
    plantWrongCount: z.boolean().optional(),
  })
  // Only a demo run may pretend the night is colder or milder than measured.
  .refine((d) => d.demo || (d.severity === undefined && !d.plantWrongCount), {
    message: "severity and a planted count are demo only",
  });

async function startRun(deps: Deps, night: string, body: unknown) {
  const parsed = startInput.safeParse(body);
  if (!parsed.success) return json(400, { error: "invalid" });
  const { demo, severity, vans, plantWrongCount = false } = parsed.data;
  // The run's name is kept with the night, so the run can be stopped later.
  const name = `${demo ? "demo" : "night"}-${night}-${deps.now().getTime()}`;
  // Take the night with one conditional write before anything starts. Of
  // two taps at the same moment only one write succeeds, so only one
  // workflow run is ever started for a night.
  try {
    await deps.ddb.send(
      new UpdateCommand({
        TableName: deps.table,
        Key: keys.nightRun(night),
        ConditionExpression: "attribute_not_exists(planState) OR planState = :closed",
        UpdateExpression:
          "SET #type = :t, night = :n, planState = :s, plantWrongCount = :p, runName = :r REMOVE cancelledAt",
        ExpressionAttributeNames: { "#type": "type" },
        ExpressionAttributeValues: {
          ":t": "NightRun",
          ":n": night,
          ":s": "planning",
          ":p": demo && plantWrongCount,
          ":r": name,
          ":closed": "closed",
        },
      }),
    );
  } catch (err) {
    if ((err as { name?: string }).name !== "ConditionalCheckFailedException") throw err;
    return json(409, { error: "a run is already going" });
  }
  let out;
  try {
    out = await deps.sfn.send(
      new StartExecutionCommand({
        stateMachineArn: deps.stateMachineArn,
        name,
        input: JSON.stringify({ table: deps.table, demo, severity, vans, night }),
      }),
    );
  } catch (err) {
    // Nothing started, so give the night back for another try.
    await deps.ddb.send(
      new UpdateCommand({
        TableName: deps.table,
        Key: keys.nightRun(night),
        ConditionExpression: "planState = :s",
        UpdateExpression: "SET planState = :closed",
        ExpressionAttributeValues: { ":s": "planning", ":closed": "closed" },
      }),
    );
    throw err;
  }
  return json(202, { started: out.executionArn?.split(":").at(-1) });
}

// Stops a run before any van leaves: while the plan is being built, or when
// the officer turns the plan down at the approval step. The night is given
// back with one conditional write, so of two taps only one wins. After
// approval this answers 409: vans may be on their way and the run goes on.
async function cancelRun(deps: Deps, night: string) {
  let before: Item | undefined;
  for (const from of ["planning", "awaiting_approval"]) {
    try {
      const out = await deps.ddb.send(
        new UpdateCommand({
          TableName: deps.table,
          Key: keys.nightRun(night),
          ConditionExpression: "planState = :s",
          UpdateExpression:
            "SET planState = :closed, cancelledAt = :at REMOVE awaitKey, awaitKind, awaitDeadline, outcome, outcomeTag",
          ExpressionAttributeValues: {
            ":s": from,
            ":closed": "closed",
            ":at": deps.now().toISOString(),
          },
          ReturnValues: "ALL_OLD",
        }),
      );
      before = { ...(out.Attributes as Item), planState: from };
      break;
    } catch (err) {
      if ((err as { name?: string }).name !== "ConditionalCheckFailedException") throw err;
    }
  }
  if (!before) return json(409, { error: "too late" });
  const name = before.runName as string | undefined;
  if (name) {
    const arn = `${deps.stateMachineArn.replace(":stateMachine:", ":execution:")}:${name}`;
    try {
      await deps.sfn.send(
        new StopExecutionCommand({ executionArn: arn, cause: "cancelled by the night officer" }),
      );
    } catch (err) {
      // The night is already given back. A run that had ended needs no stop.
      console.error("stop failed", (err as Error).name);
    }
  }
  // A plan that was turned down leaves nothing behind: its stops and vans
  // go, and its reports are free for the next plan. Nobody was visited.
  if (before.planState === "awaiting_approval" && before.runId) {
    for (const i of await nightItems(deps, night)) {
      if ((i.type === "Stop" || i.type === "Van") && i.runId === before.runId) {
        await deps.ddb.send(
          new DeleteCommand({ TableName: deps.table, Key: { PK: i.PK, SK: i.SK } }),
        );
      }
      if (i.type === "Report" && i.plannedIn === before.runId) {
        await deps.ddb.send(
          new UpdateCommand({
            TableName: deps.table,
            Key: { PK: i.PK, SK: i.SK },
            UpdateExpression: "REMOVE plannedIn",
          }),
        );
      }
    }
  }
  return json(200, { cancelled: true });
}

// A link to the photo of the spot on one of tonight's reports. The photo
// had every face covered before it was saved, and the link lasts 15 minutes.
async function reportPhoto(deps: Deps, night: string, id: string) {
  const got = await deps.ddb.send(
    new GetCommand({
      TableName: deps.table,
      Key: keys.report(night, id),
      ProjectionExpression: "photoKey",
    }),
  );
  const key = got.Item?.photoKey as string | undefined;
  if (!key || !deps.signPhoto) return json(404, { error: "no photo" });
  return json(200, { url: await deps.signPhoto(key) });
}

// The officer removes a report that should not be acted on: a mistake, a
// double or a test. The item and its photo both go, so nothing of it is
// left anywhere. A report inside a run that is still going is kept, because
// a crew may be on its way to that spot.
async function deleteReport(deps: Deps, night: string, id: string) {
  const [got, meta] = await Promise.all([
    deps.ddb.send(new GetCommand({ TableName: deps.table, Key: keys.report(night, id) })),
    deps.ddb.send(new GetCommand({ TableName: deps.table, Key: keys.nightRun(night) })),
  ]);
  const report = got.Item;
  if (!report) return json(404, { error: "no report" });
  const run = meta.Item;
  const running = run?.planState && run.planState !== "closed";
  if (running && report.plannedIn && report.plannedIn === run?.runId) {
    return json(409, { error: "in a running plan" });
  }
  const photo = report.photoKey as string | undefined;
  if (photo && deps.deletePhoto) {
    try {
      await deps.deletePhoto(photo);
    } catch (err) {
      // The report still goes. With it gone nothing links to the photo, and
      // the bucket removes the file itself after 2 days.
      console.error("photo delete failed", (err as Error).name);
    }
  }
  await deps.ddb.send(new DeleteCommand({ TableName: deps.table, Key: keys.report(night, id) }));
  return json(200, { deleted: true });
}

export async function route(deps: Deps, event: NightEvent) {
  const claims = event.requestContext.authorizer?.jwt?.claims;
  const username = (claims?.username ?? claims?.["cognito:username"]) as string | undefined;
  if (!claims || !username) return json(401, { error: "sign in" });
  const groups = groupsOf(claims);
  const method = event.requestContext.http.method;
  const path = event.rawPath.replace(/\/+$/, "");
  const night = nightOf(deps.now());
  const need = (group: string) =>
    groups.includes(group) ? null : json(403, { error: `${group} only` });
  let body: unknown = undefined;
  if (method === "POST") {
    try {
      body = JSON.parse(event.body ?? "");
    } catch {
      return json(400, { error: "invalid" });
    }
  }

  if (method === "GET" && path === "/night")
    return need("officer") ?? json(200, await officerNight(deps, night));
  const photo = path.match(/^\/night\/reports\/([0-9a-f-]{8,40})\/photo$/);
  if (method === "GET" && photo) return need("officer") ?? reportPhoto(deps, night, photo[1]!);
  const gone = path.match(/^\/night\/reports\/([0-9a-f-]{8,40})\/delete$/);
  if (method === "POST" && gone) return need("officer") ?? deleteReport(deps, night, gone[1]!);
  if (method === "POST" && path === "/night/start")
    return need("officer") ?? startRun(deps, night, body);
  if (method === "POST" && path === "/night/cancel")
    return need("officer") ?? cancelRun(deps, night);
  if (method === "GET" && path === "/crew/run")
    return need("crew") ?? json(200, await crewRun(deps, night, username));
  if (method === "GET" && path === "/shelter/me") {
    return need("caretaker") ?? json(200, await caretakerShelter(deps, night, username));
  }
  if (method === "POST" && path === "/shelter/beds")
    return need("caretaker") ?? setBeds(deps, night, username, body);
  return json(404, { error: "not found" });
}
