// Public API, no sign in.
//   GET  /tonight   cold check, nearest shelters with free beds, tonight's reports (rounded)
//   POST /reports   files a report with an exact pin, a landmark note, a count
//                   and an optional photo of the spot with every face covered
// Exact pins and notes never leave this API. They go only to the assigned crew
// through the pin API.

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  BatchGetCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { keepPhoto, MAX_PHOTO_BYTES, NotAPhoto, type PhotoDeps } from "../photo/handler";
import { CalculateRouteMatrixCommand, GeoRoutesClient } from "@aws-sdk/client-geo-routes";
import { z } from "zod";
import {
  distanceKm,
  insideDelhi,
  nightOf,
  ORIGINS,
  roundPoint,
  type OriginId,
} from "../../shared/geo";
import { keys } from "../../shared/keys";

const REGION = "ap-south-1";
const REPORT_TTL_SECONDS = 48 * 3600;
const REPORTS_PER_HOUR = 5;
const CANDIDATES = 15;
const SHOWN = 5;

export interface Deps {
  ddb: Pick<DynamoDBDocumentClient, "send">;
  routes: Pick<GeoRoutesClient, "send">;
  // Where a report's photo is checked for faces and saved. Without it photos are ignored.
  photos?: PhotoDeps;
  table: string;
  now: () => Date;
}

export interface HttpEvent {
  rawPath: string;
  body?: string | null;
  queryStringParameters?: Record<string, string | undefined> | null;
  requestContext: { http: { method: string; sourceIp: string } };
}

export interface HttpResult {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

const json = (statusCode: number, body: unknown): HttpResult => ({
  statusCode,
  headers: { "content-type": "application/json", "cache-control": "no-store" },
  body: JSON.stringify(body),
});

// ---------- reports ----------

const PHONE = /(?:\+?91[\s-]?|0)?[6-9]\d{9}/;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;

// Digits written in Devanagari count as digits, and so do digits split by
// spaces, dashes, dots or brackets.
const looksLikePhone = (note: string) =>
  PHONE.test(
    note
      .replace(/[\u0966-\u096F]/g, (d) => String(d.charCodeAt(0) - 0x0966))
      .replace(/[\s\-.()]/g, ""),
  );

export const reportInput = z.object({
  lat: z.number().finite(),
  lng: z.number().finite(),
  people: z.number().int().min(1).max(10),
  note: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((s) => (s ? s : undefined)),
  // A photo of the spot as base64. The page shrinks it before sending.
  photo: z
    .string()
    .max(Math.ceil((MAX_PHOTO_BYTES * 4) / 3) + 64)
    .optional(),
});

export type ReportError = "invalid" | "outside" | "contact" | "rate" | "photo";

export function checkReport(
  input: unknown,
): { ok: true; value: z.infer<typeof reportInput> } | { ok: false; error: ReportError } {
  const parsed = reportInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const v = parsed.data;
  if (!insideDelhi(v)) return { ok: false, error: "outside" };
  // The note says where to look, never who to call.
  if (v.note && (looksLikePhone(v.note) || EMAIL.test(v.note))) {
    return { ok: false, error: "contact" };
  }
  return { ok: true, value: v };
}

export function reportItem(
  input: z.infer<typeof reportInput>,
  now: Date,
  id: string = randomUUID(),
) {
  const night = nightOf(now);
  const rounded = roundPoint(input);
  return {
    ...keys.report(night, id),
    type: "Report",
    id,
    night,
    // Exact pin and note, for the assigned crew only.
    exactLat: input.lat,
    exactLng: input.lng,
    note: input.note ?? null,
    // What every public view shows.
    lat: rounded.lat,
    lng: rounded.lng,
    people: input.people,
    status: "new",
    tag: "LIVE",
    createdAt: now.toISOString(),
    ttl: Math.floor(now.getTime() / 1000) + REPORT_TTL_SECONDS,
  };
}

// A salt that changes every day, so IP hashes cannot be linked across days.
async function dailySalt(deps: Pick<Deps, "ddb" | "table" | "now">, day: string): Promise<string> {
  const key = { PK: `RATESALT#${day}`, SK: "META" };
  const fresh = randomBytes(16).toString("hex");
  try {
    await deps.ddb.send(
      new PutCommand({
        TableName: deps.table,
        Item: { ...key, salt: fresh, ttl: Math.floor(deps.now().getTime() / 1000) + 2 * 86400 },
        ConditionExpression: "attribute_not_exists(PK)",
      }),
    );
    return fresh;
  } catch (err) {
    if ((err as { name?: string }).name !== "ConditionalCheckFailedException") throw err;
    const out = await deps.ddb.send(new GetCommand({ TableName: deps.table, Key: key }));
    return out.Item!.salt as string;
  }
}

// Counts reports per hashed IP per hour. Returns false once over the limit.
export async function underRateLimit(
  deps: Pick<Deps, "ddb" | "table" | "now">,
  ip: string,
): Promise<boolean> {
  const now = deps.now();
  const hour = now.toISOString().slice(0, 13);
  const salt = await dailySalt(deps, hour.slice(0, 10));
  const hash = createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
  const out = await deps.ddb.send(
    new UpdateCommand({
      TableName: deps.table,
      Key: { PK: `RATE#${hash}`, SK: hour },
      UpdateExpression: "ADD hits :one SET #ttl = :ttl",
      ExpressionAttributeNames: { "#ttl": "ttl" },
      ExpressionAttributeValues: { ":one": 1, ":ttl": Math.floor(now.getTime() / 1000) + 7200 },
      ReturnValues: "UPDATED_NEW",
    }),
  );
  return (out.Attributes?.hits as number) <= REPORTS_PER_HOUR;
}

async function postReport(deps: Deps, event: HttpEvent): Promise<HttpResult> {
  let body: unknown;
  try {
    body = JSON.parse(event.body ?? "");
  } catch {
    return json(400, { error: "invalid" });
  }
  const checked = checkReport(body);
  if (!checked.ok) return json(400, { error: checked.error });
  if (!(await underRateLimit(deps, event.requestContext.http.sourceIp))) {
    return json(429, { error: "rate" });
  }
  const { photo, ...input } = checked.value;
  const item: ReturnType<typeof reportItem> & { photoKey?: string; photoFaces?: number } =
    reportItem(input, deps.now());
  // The report matters more than its photo. A photo that is not a picture is
  // refused. A photo whose faces could not be checked is dropped and the
  // report still goes in.
  let kept: "none" | "kept" | "dropped" = "none";
  if (photo && deps.photos) {
    try {
      const saved = await keepPhoto(deps.photos, item.night, item.id, photo);
      item.photoKey = saved.key;
      item.photoFaces = saved.faces;
      kept = "kept";
    } catch (err) {
      if (err instanceof NotAPhoto) return json(400, { error: "photo" });
      console.error("photo dropped", (err as Error).name);
      kept = "dropped";
    }
  }
  await deps.ddb.send(new PutCommand({ TableName: deps.table, Item: item }));
  return json(201, { id: item.id, night: item.night, photo: kept });
}

// ---------- tonight ----------

interface ShelterItem {
  code: string;
  name: string | null;
  shelterType: string | null;
  zone: string;
  lat: number | null;
  lng: number | null;
  locationTag: "REAL" | "ESTIMATE" | null;
  capacity: number | null;
}

interface BedsItem {
  code: string;
  freeBeds: number | null;
  basedOn: string | null;
  tag: "ESTIMATE" | "LIVE";
  setAt?: string;
}

interface Nearest {
  code: string;
  driveSeconds: number;
  distanceMeters: number;
}

async function scanAll<T>(
  deps: Deps,
  filter: string,
  names: Record<string, string>,
  values: Record<string, unknown>,
) {
  const items: T[] = [];
  let start: Record<string, unknown> | undefined;
  do {
    const out = await deps.ddb.send(
      new ScanCommand({
        TableName: deps.table,
        FilterExpression: filter,
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
        ExclusiveStartKey: start,
      }),
    );
    items.push(...((out.Items ?? []) as T[]));
    start = out.LastEvaluatedKey;
  } while (start);
  return items;
}

// Picks the shelters with free beds that are quickest to drive to, once a
// night per origin, and keeps the answer so the route matrix runs once.
async function nearestShelters(deps: Deps, night: string, originId: OriginId): Promise<Nearest[]> {
  const cacheKey = { PK: `NIGHT#${night}`, SK: `NEAREST#${originId}` };
  const cached = await deps.ddb.send(new GetCommand({ TableName: deps.table, Key: cacheKey }));
  if (cached.Item) return cached.Item.shelters as Nearest[];

  const origin = ORIGINS[originId];
  const shelters = await scanAll<ShelterItem>(
    deps,
    "#type = :s",
    { "#type": "type" },
    { ":s": "Shelter" },
  );
  const beds = await scanAll<BedsItem>(
    deps,
    "#type = :b AND #date = :d",
    { "#type": "type", "#date": "date" },
    { ":b": "FreeBeds", ":d": night },
  );
  const bedsByCode = new Map(beds.map((b) => [b.code, b]));

  const candidates = shelters
    .filter((s) => s.lat !== null && s.lng !== null && (bedsByCode.get(s.code)?.freeBeds ?? 0) > 0)
    .map((s) => ({ s, km: distanceKm(origin, { lat: s.lat!, lng: s.lng! }) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, CANDIDATES);
  if (candidates.length === 0) return [];

  const out = await deps.routes.send(
    new CalculateRouteMatrixCommand({
      Origins: [{ Position: [origin.lng, origin.lat] }],
      Destinations: candidates.map(({ s }) => ({ Position: [s.lng!, s.lat!] })),
      RoutingBoundary: { Unbounded: true },
      TravelMode: "Car",
    }),
  );
  const row = out.RouteMatrix?.[0] ?? [];
  const nearest = candidates
    .map(({ s }, i) => ({
      code: s.code,
      driveSeconds: row[i]?.Duration ?? Number.POSITIVE_INFINITY,
      distanceMeters: row[i]?.Distance ?? 0,
    }))
    .filter((n) => Number.isFinite(n.driveSeconds))
    .sort((a, b) => a.driveSeconds - b.driveSeconds)
    .slice(0, SHOWN);

  await deps.ddb.send(
    new PutCommand({
      TableName: deps.table,
      Item: { ...cacheKey, type: "Nearest", shelters: nearest, origin: originId },
    }),
  );
  return nearest;
}

// Every number in the response carries its tag.
export async function tonight(deps: Deps, originId: OriginId) {
  const night = nightOf(deps.now());
  const origin = ORIGINS[originId];

  const run = await deps.ddb.send(
    new GetCommand({ TableName: deps.table, Key: keys.nightRun(night) }),
  );
  const coldCheck = run.Item?.coldCheck
    ? { ...run.Item.coldCheck, severity: run.Item.severity as string }
    : null;

  const nearest = await nearestShelters(deps, night, originId);
  let shelters: unknown[] = [];
  let total = 0;
  let totalTag: "ESTIMATE" | "LIVE" = "LIVE";
  if (nearest.length > 0) {
    const got = await deps.ddb.send(
      new BatchGetCommand({
        RequestItems: {
          [deps.table]: {
            Keys: nearest.flatMap((n) => [keys.shelter(n.code), keys.freeBeds(n.code, night)]),
          },
        },
      }),
    );
    const items = got.Responses?.[deps.table] ?? [];
    const shelterBy = new Map(
      items.filter((i) => i.type === "Shelter").map((i) => [i.code, i as ShelterItem]),
    );
    const bedsBy = new Map(
      items.filter((i) => i.type === "FreeBeds").map((i) => [i.code, i as BedsItem]),
    );
    shelters = nearest.map((n) => {
      const s = shelterBy.get(n.code);
      const b = bedsBy.get(n.code);
      const freeBeds = b?.freeBeds ?? null;
      if (freeBeds !== null) total += freeBeds;
      if (b?.tag !== "LIVE") totalTag = "ESTIMATE";
      return {
        code: n.code,
        name: s?.name ?? null,
        type: s?.shelterType ?? null,
        zone: s?.zone ?? null,
        driveMinutes: Math.round(n.driveSeconds / 60),
        driveTag: "ESTIMATE",
        freeBeds,
        freeBedsTag: b?.tag ?? "ESTIMATE",
        basedOn: b?.basedOn ?? null,
        setAt: b?.setAt ?? null,
        locationTag: s?.locationTag ?? null,
      };
    });
  }

  const reportItems = await deps.ddb.send(
    new QueryCommand({
      TableName: deps.table,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :r)",
      ExpressionAttributeValues: { ":pk": `NIGHT#${night}`, ":r": "REPORT#" },
      ProjectionExpression: "lat, lng, people, tag",
    }),
  );
  // Rounded again on the way out, so no exact pin can slip through.
  const reports = (reportItems.Items ?? []).map((r) => ({
    ...roundPoint({ lat: r.lat as number, lng: r.lng as number }),
    people: r.people as number,
    tag: (r.tag as string) ?? "LIVE",
  }));

  return {
    night,
    origin: { id: originId, name: origin.name, nameHi: origin.nameHi },
    coldCheck,
    shelters,
    freeBedsNear: {
      total: nearest.length > 0 ? total : null,
      tag: nearest.length > 0 ? totalTag : "ESTIMATE",
      shelters: nearest.length,
    },
    reportsTonight: {
      reports: reports.length,
      people: reports.reduce((sum, r) => sum + r.people, 0),
      tag: "LIVE",
      points: reports,
    },
  };
}

// ---------- routing ----------

export async function route(deps: Deps, event: HttpEvent): Promise<HttpResult> {
  const method = event.requestContext.http.method;
  const path = event.rawPath.replace(/\/+$/, "");
  if (method === "GET" && path === "/tonight") {
    const origin = (event.queryStringParameters?.origin ?? "kashmere-gate") as OriginId;
    if (!Object.hasOwn(ORIGINS, origin)) return json(400, { error: "origin" });
    return json(200, await tonight(deps, origin));
  }
  if (method === "POST" && path === "/reports") return postReport(deps, event);
  return json(404, { error: "not found" });
}

export function defaultDeps(table = process.env.TABLE_NAME): Deps {
  if (!table) throw new Error("Set TABLE_NAME");
  return {
    ddb: DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }), {
      marshallOptions: { removeUndefinedValues: true },
    }),
    routes: new GeoRoutesClient({ region: REGION }),
    table,
    now: () => new Date(),
  };
}

export const handler = async (event: HttpEvent) => route(defaultDeps(), event);
