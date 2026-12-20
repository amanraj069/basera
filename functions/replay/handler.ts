// Night replay and the morning view. Public, so nothing here is exact:
// stops are at the rounded spot, with no pins, notes, crews or task tokens.
//   GET /replays          the saved nights, newest first
//   GET /replay/{date}    one night: stops, every step with its time and tag,
//                         the outcome and the refusal hotspots
// When the tally closes a night, the worker saves its replay to S3 under
// replays/<date>/<runId>.json, so a night stays replayable after its items
// expire. Demo nights are saved the same way and tagged SIMULATED.

import {
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  type S3Client,
} from "@aws-sdk/client-s3";
import { BatchGetCommand, QueryCommand, type DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { roundPoint } from "../../shared/geo";
import { keys } from "../../shared/keys";

type Item = Record<string, unknown>;
type Tag = "LIVE" | "SIMULATED";

export interface Deps {
  ddb: Pick<DynamoDBDocumentClient, "send">;
  s3: Pick<S3Client, "send">;
  table: string;
  bucket: string;
}

// Which state a stop is in after each kind of step.
const STATE_AFTER: Record<string, string> = {
  planned: "planned",
  approved: "approved",
  accepted: "accepted",
  "picked up": "picked_up",
  rerouted: "picked_up",
  "not arrived": "picked_up",
  "shelter full": "picked_up",
  // Saved nights before 20 Dec say "bed given", later ones "dropped at shelter".
  "bed given": "sheltered",
  "dropped at shelter": "sheltered",
  refused: "refused",
  "medical handoff": "medical",
  escalated: "escalated",
};

export const stateAfter = (step: string, revisit: boolean) =>
  step === "revisit queued"
    ? revisit
      ? "accepted"
      : "revisit_queued"
    : (STATE_AFTER[step] ?? null);

export interface ReplayStop {
  van: number;
  stop: number;
  revisit: boolean;
  people: number;
  lat: number;
  lng: number;
  zone: string | null;
  shelter: { code: string; name: string; driveMinutes: number } | null;
  state: string;
  refusalReason: string | null;
  escalatedBecause: string | null;
  tag: Tag;
  history: { at: string; step: string; reason?: string }[];
}

export interface ReplayEvent {
  at: string;
  van: number;
  stop: number;
  revisit: boolean;
  step: string;
  state: string | null;
  reason: string | null;
  people: number;
  tag: Tag;
}

export interface Replay {
  night: string;
  runId: string;
  demo: boolean;
  tag: Tag;
  savedAt: string | null;
  severity: string | null;
  severityTag: string | null;
  coldCheck: { minC: number; severity: string; source: string; readAt: string } | null;
  outcome: Item | null;
  outcomeTag: string | null;
  stops: ReplayStop[];
  events: ReplayEvent[];
  hotspots: { zone: string; reason: string; refusals: number; people: number; tag: string }[];
  shelters: {
    code: string;
    name: string;
    zone: string | null;
    purpose: string | null;
    lat: number;
    lng: number;
    freeBeds: null;
    freeBedsTag: "ESTIMATE";
  }[];
}

// Pure: the public replay of one run from its night items.
export function buildReplay(items: Item[], shelterItems: Item[]): Replay | null {
  const meta = items.find((i) => i.SK === "META");
  const runId = meta?.runId as string | undefined;
  if (!meta || !runId) return null;
  const demo = meta.demo === true;
  const tag: Tag = demo ? "SIMULATED" : "LIVE";

  const stops: ReplayStop[] = items
    .filter((i) => i.type === "Stop" && i.runId === runId)
    .map((s) => {
      const sh = s.shelter as Item | null | undefined;
      const point = roundPoint({ lat: s.lat as number, lng: s.lng as number });
      return {
        van: s.van as number,
        stop: s.stop as number,
        revisit: s.revisit === true,
        people: s.people as number,
        ...point,
        zone: (s.zone as string | undefined) ?? null,
        shelter: sh
          ? {
              code: sh.code as string,
              name: sh.name as string,
              driveMinutes: sh.driveMinutes as number,
            }
          : null,
        state: s.state as string,
        refusalReason: (s.refusalReason as string | null | undefined) ?? null,
        escalatedBecause: (s.escalatedBecause as string | undefined) ?? null,
        tag: (s.tag as Tag | undefined) ?? tag,
        history: ((s.history as Item[] | undefined) ?? []).map((h) => ({
          at: h.at as string,
          step: h.step as string,
          ...(h.refusalReason ? { reason: h.refusalReason as string } : {}),
        })),
      };
    })
    .sort((a, b) => a.van - b.van || a.stop - b.stop || Number(a.revisit) - Number(b.revisit));

  const events: ReplayEvent[] = stops
    .flatMap((s) =>
      s.history.map((h) => ({
        at: h.at,
        van: s.van,
        stop: s.stop,
        revisit: s.revisit,
        step: h.step,
        state: stateAfter(h.step, s.revisit),
        reason: h.reason ?? null,
        people: s.people,
        tag: s.tag,
      })),
    )
    .sort((a, b) => a.at.localeCompare(b.at) || a.van - b.van || a.stop - b.stop);

  const used = new Set(stops.map((s) => s.shelter?.code).filter(Boolean));
  const coldCheck = meta.coldCheck as Item | undefined;
  return {
    night: meta.night as string,
    runId,
    demo,
    tag,
    savedAt: null,
    severity:
      (meta.planSeverity as string | undefined) ?? (meta.severity as string | undefined) ?? null,
    severityTag: (meta.planSeverityTag as string | undefined) ?? null,
    coldCheck: coldCheck
      ? {
          minC: coldCheck.minC as number,
          severity: meta.severity as string,
          source: coldCheck.source as string,
          readAt: coldCheck.readAt as string,
        }
      : null,
    outcome: (meta.outcome as Item | undefined) ?? null,
    outcomeTag: (meta.outcomeTag as string | undefined) ?? null,
    stops,
    events,
    hotspots: items
      .filter((i) => i.type === "Hotspot")
      .map((h) => ({
        zone: h.zone as string,
        reason: h.reason as string,
        refusals: h.refusals as number,
        people: h.people as number,
        tag: (h.tag as string | undefined) ?? tag,
      }))
      .sort((a, b) => b.refusals - a.refusals || b.people - a.people),
    shelters: shelterItems
      .filter((s) => used.has(s.code as string) && typeof s.lat === "number")
      .map((s) => ({
        code: s.code as string,
        name: s.name as string,
        zone: (s.zone as string | undefined) ?? null,
        purpose: (s.purpose as string | undefined) ?? null,
        lat: s.lat as number,
        lng: s.lng as number,
        freeBeds: null,
        freeBedsTag: "ESTIMATE",
      })),
  };
}

async function liveReplay(deps: Deps, night: string): Promise<Replay | null> {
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
  const codes = [
    ...new Set(
      items
        .filter((i) => i.type === "Stop")
        .map((i) => (i.shelter as Item | null)?.code as string | undefined)
        .filter((c): c is string => Boolean(c)),
    ),
  ];
  const shelters = codes.length
    ? ((
        await deps.ddb.send(
          new BatchGetCommand({
            RequestItems: { [deps.table]: { Keys: codes.map((c) => keys.shelter(c)) } },
          }),
        )
      ).Responses?.[deps.table] ?? [])
    : [];
  return buildReplay(items, shelters);
}

const replayKey = (night: string, runId: string) => `replays/${night}/${runId}.json`;

// Saves the replay of the night's latest run. Called after the tally.
export async function saveReplay(deps: Deps, night: string, now = new Date()) {
  const replay = await liveReplay(deps, night);
  if (!replay) return null;
  const saved = { ...replay, savedAt: now.toISOString() };
  const key = replayKey(night, replay.runId);
  await deps.s3.send(
    new PutObjectCommand({
      Bucket: deps.bucket,
      Key: key,
      Body: JSON.stringify(saved),
      ContentType: "application/json",
    }),
  );
  return { key, replay: saved };
}

async function savedKeys(deps: Deps, prefix: string) {
  const out = await deps.s3.send(new ListObjectsV2Command({ Bucket: deps.bucket, Prefix: prefix }));
  return (out.Contents ?? [])
    .filter((o) => o.Key?.endsWith(".json"))
    .sort((a, b) => (b.LastModified?.getTime() ?? 0) - (a.LastModified?.getTime() ?? 0));
}

export async function listReplays(deps: Deps) {
  return (await savedKeys(deps, "replays/")).map((o) => {
    const [, night, file] = o.Key!.split("/");
    const runId = file!.replace(/\.json$/, "");
    return {
      night: night!,
      runId,
      tag: runId.startsWith("demo-") ? "SIMULATED" : "LIVE",
      savedAt: o.LastModified?.toISOString() ?? null,
    };
  });
}

export async function getReplay(deps: Deps, night: string, runId?: string): Promise<Replay | null> {
  const saved = (await savedKeys(deps, `replays/${night}/`)).filter(
    (o) => !runId || o.Key === replayKey(night, runId),
  );
  if (saved[0]) {
    const got = await deps.s3.send(
      new GetObjectCommand({ Bucket: deps.bucket, Key: saved[0].Key }),
    );
    return JSON.parse(await got.Body!.transformToString()) as Replay;
  }
  // Not closed yet: build it from tonight's items.
  const live = await liveReplay(deps, night);
  return live && (!runId || live.runId === runId) ? live : null;
}

const json = (statusCode: number, body: unknown) => ({
  statusCode,
  headers: { "content-type": "application/json", "cache-control": "no-store" },
  body: JSON.stringify(body),
});

export async function route(
  deps: Deps,
  event: { rawPath: string; queryStringParameters?: Record<string, string | undefined> | null },
) {
  const path = event.rawPath.replace(/\/+$/, "");
  if (path === "/replays") return json(200, { replays: await listReplays(deps) });
  const m = /^\/replay\/(\d{4}-\d{2}-\d{2})$/.exec(path);
  if (!m) return json(404, { error: "not found" });
  const run = event.queryStringParameters?.run;
  if (run !== undefined && !/^[\w-]{1,80}$/.test(run)) return json(400, { error: "invalid" });
  const replay = await getReplay(deps, m[1]!, run);
  return replay ? json(200, replay) : json(404, { error: "no run that night" });
}
