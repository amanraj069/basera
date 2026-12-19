// Harvest: reads the saved shelter board pages from S3, writes shelters,
// their 30 REAL nights and tonight's free beds ESTIMATE to the table.
// Shelters the board gives no usable coordinates for are placed once with
// Amazon Location Places and marked approximate.

import { GetObjectCommand, ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  BatchWriteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
} from "@aws-sdk/lib-dynamodb";
import { GeoPlacesClient, SearchTextCommand } from "@aws-sdk/client-geo-places";
import { gsi1, keys } from "../../shared/keys";
import { estimateFreeBeds, parseDetailPage, type ShelterPage } from "./parse";

const REGION = "ap-south-1";
const RAW_PREFIX = "raw/delhishelterboard/";
const BOARD_SOURCE = "Delhi shelter board public occupancy page";
// Delhi bounds, as [west, south, east, north].
const DELHI_BOX = [76.8, 28.3, 77.4, 29.0];
const DELHI_CENTRE = [77.21, 28.63];

export type LocationSource = "board" | "places";

export interface Location {
  lat: number;
  lng: number;
  source: LocationSource;
}

// Zone is the revenue district, the area name people know.
export function zoneOf(page: ShelterPage): string {
  return page.district ?? "Unknown";
}

// Drops notes in brackets and extra marks that confuse place search.
export function searchName(page: ShelterPage): string {
  const name = (page.name ?? "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[-–]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return [name, page.district, "Delhi"].filter(Boolean).join(", ");
}

export function insideDelhi([lng, lat]: number[]): boolean {
  const [w, s, e, n] = DELHI_BOX as [number, number, number, number];
  return lng! >= w && lng! <= e && lat! >= s && lat! <= n;
}

export function buildItems(
  page: ShelterPage,
  nsid: number,
  location: Location | null,
  savedOn: string,
  tonight: string,
) {
  const source = `${BOARD_SOURCE}, saved ${savedOn}`;
  const shelter = {
    ...keys.shelter(page.code),
    ...gsi1.shelterInZone(zoneOf(page), page.code),
    type: "Shelter",
    code: page.code,
    nsid,
    name: page.name,
    status: page.status,
    capacity: page.capacity,
    shelterType: page.type,
    purpose: page.purpose,
    cluster: page.cluster,
    district: page.district,
    zone: zoneOf(page),
    lat: location?.lat ?? null,
    lng: location?.lng ?? null,
    // Board coordinates are REAL. Places results are approximate.
    locationSource: location?.source ?? null,
    locationTag: location ? (location.source === "board" ? "REAL" : "ESTIMATE") : null,
    tag: "REAL",
    source,
    savedOn,
  };

  const nights = page.nights.map((n) => ({
    ...keys.nightOccupancy(page.code, n.date),
    type: "NightOccupancy",
    code: page.code,
    date: n.date,
    night: n.night,
    day: n.day,
    reported: n.night !== null,
    tag: "REAL",
    source,
  }));

  const estimate = estimateFreeBeds(page.capacity, page.nights, tonight);
  const freeBeds = {
    ...keys.freeBeds(page.code, tonight),
    type: "FreeBeds",
    code: page.code,
    date: tonight,
    freeBeds: estimate?.freeBeds ?? null,
    basedOn: estimate?.basedOn ?? null,
    capacity: page.capacity,
    tag: "ESTIMATE",
    method: "capacity minus the latest reported night within 3 nights",
  };

  return { shelter, nights, freeBeds };
}

export interface Deps {
  s3: S3Client;
  ddb: DynamoDBDocumentClient;
  places: GeoPlacesClient;
  bucket: string;
  table: string;
}

async function latestSavedOn(deps: Deps): Promise<string> {
  const out = await deps.s3.send(
    new ListObjectsV2Command({ Bucket: deps.bucket, Prefix: RAW_PREFIX, Delimiter: "/" }),
  );
  const dates = (out.CommonPrefixes ?? [])
    .map((p) => p.Prefix!.slice(RAW_PREFIX.length, -1))
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  const latest = dates.at(-1);
  if (!latest) throw new Error("no saved pages in S3");
  return latest;
}

async function readText(deps: Deps, key: string): Promise<string> {
  const out = await deps.s3.send(new GetObjectCommand({ Bucket: deps.bucket, Key: key }));
  return out.Body!.transformToString();
}

// Uses the board's coordinates, else a stored Places result, else asks Places once.
async function locate(deps: Deps, page: ShelterPage): Promise<Location | null> {
  if (page.lat !== null && page.lng !== null) {
    return { lat: page.lat, lng: page.lng, source: "board" };
  }
  const stored = await deps.ddb.send(
    new GetCommand({ TableName: deps.table, Key: keys.shelter(page.code) }),
  );
  const item = stored.Item;
  if (item?.locationSource === "places" && item.lat !== null && item.lng !== null) {
    return { lat: item.lat, lng: item.lng, source: "places" };
  }
  const result = await deps.places.send(
    new SearchTextCommand({
      QueryText: searchName(page),
      MaxResults: 1,
      BiasPosition: DELHI_CENTRE,
      Filter: { IncludeCountries: ["IND"] },
      IntendedUse: "Storage",
    }),
  );
  const position = result.ResultItems?.[0]?.Position;
  if (!position || !insideDelhi(position)) return null;
  return { lng: position[0]!, lat: position[1]!, source: "places" };
}

async function writeAll(deps: Deps, items: Record<string, unknown>[]) {
  for (let i = 0; i < items.length; i += 25) {
    let pending = items.slice(i, i + 25).map((Item) => ({ PutRequest: { Item } }));
    for (let attempt = 0; pending.length > 0; attempt++) {
      if (attempt > 5) throw new Error("batch write kept returning unprocessed items");
      const out = await deps.ddb.send(
        new BatchWriteCommand({ RequestItems: { [deps.table]: pending } }),
      );
      pending = (out.UnprocessedItems?.[deps.table] ?? []) as typeof pending;
      if (pending.length) await new Promise((r) => setTimeout(r, 200 * 2 ** attempt));
    }
  }
}

// Tonight's estimate never replaces a number a caretaker has set. A
// harvest that runs again during the night leaves LIVE free beds alone.
export async function writeEstimate(
  deps: Pick<Deps, "ddb" | "table">,
  freeBeds: Record<string, unknown>,
) {
  try {
    await deps.ddb.send(
      new PutCommand({
        TableName: deps.table,
        Item: freeBeds,
        ConditionExpression: "attribute_not_exists(PK) OR #tag <> :live",
        ExpressionAttributeNames: { "#tag": "tag" },
        ExpressionAttributeValues: { ":live": "LIVE" },
      }),
    );
    return true;
  } catch (err) {
    if ((err as { name?: string }).name !== "ConditionalCheckFailedException") throw err;
    return false;
  }
}

// Date in India.
export function istDate(now: Date): string {
  return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

export async function runHarvest(deps: Deps, now = new Date()) {
  const savedOn = await latestSavedOn(deps);
  const tonight = istDate(now);
  const manifest = JSON.parse(await readText(deps, `${RAW_PREFIX}${savedOn}/manifest.json`)) as {
    shelters: { nsid: number }[];
  };

  const totals = { shelters: 0, nights: 0, reportedNights: 0, fromBoard: 0, fromPlaces: 0 };
  const unplaced: string[] = [];
  const withEstimate: string[] = [];

  for (const { nsid } of manifest.shelters) {
    const html = await readText(deps, `${RAW_PREFIX}${savedOn}/ns-${nsid}.html`);
    const page = parseDetailPage(html, savedOn);
    const location = await locate(deps, page);
    const { shelter, nights, freeBeds } = buildItems(page, nsid, location, savedOn, tonight);
    await writeAll(deps, [shelter, ...nights]);
    await writeEstimate(deps, freeBeds);

    totals.shelters++;
    totals.nights += nights.length;
    totals.reportedNights += nights.filter((n) => n.reported).length;
    if (location?.source === "board") totals.fromBoard++;
    else if (location?.source === "places") totals.fromPlaces++;
    else unplaced.push(page.code);
    if (freeBeds.freeBeds !== null) withEstimate.push(page.code);
  }

  const summary = {
    savedOn,
    tonight,
    ...totals,
    unplaced: unplaced.length,
    withEstimate: withEstimate.length,
  };
  await writeAll(deps, [
    { ...keys.harvest(now.toISOString()), type: "Harvest", ...summary, unplacedCodes: unplaced },
  ]);
  return summary;
}

function defaultDeps(): Deps {
  const bucket = process.env.RAW_BUCKET;
  const table = process.env.TABLE_NAME;
  if (!bucket || !table) throw new Error("Set RAW_BUCKET and TABLE_NAME");
  return {
    s3: new S3Client({ region: REGION }),
    ddb: DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }), {
      marshallOptions: { removeUndefinedValues: true },
    }),
    places: new GeoPlacesClient({ region: REGION }),
    bucket,
    table,
  };
}

// Lambda entry point. Runs daily at 10:00 IST once Lambda is available.
export const handler = async () => {
  const summary = await runHarvest(defaultDeps());
  console.log(JSON.stringify({ harvest: summary }));
  return summary;
};

// Local run: RAW_BUCKET=... TABLE_NAME=... pnpm harvest
if (process.argv[1]?.endsWith("harvest/handler.ts")) {
  handler().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
