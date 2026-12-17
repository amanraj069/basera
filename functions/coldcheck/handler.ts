// Cold check: reads tonight's minimum for Safdarjung from Open-Meteo, compares
// it with the 1991 to 2020 normal for the date, applies the IMD rule and
// writes tonight's NIGHT item. The night always opens. Severity only decides
// revisits and how the crew briefing reads.

import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { coldRule, revisitsOn, type ColdResult } from "../../shared/coldRule";
import { keys } from "../../shared/keys";

const REGION = "ap-south-1";
export const STATION = { name: "Safdarjung", lat: 28.58, lng: 77.21 };
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive";
const NORMALS_KEY = "climate/safdarjung-normals-1991-2020.json";
// Half width of the calendar window averaged into each day's normal.
const NORMAL_WINDOW_DAYS = 3;

export interface Hourly {
  time: string[];
  temperature_2m: (number | null)[];
}

// Lowest hourly reading from 18:00 tonight to 09:00 tomorrow, local time.
export function tonightMin(hourly: Hourly, tonight: string): number {
  const next = addDays(tonight, 1);
  const from = `${tonight}T18:00`;
  const to = `${next}T09:00`;
  const values = hourly.time
    .map((t, i) => ({ t, v: hourly.temperature_2m[i] }))
    .filter((x) => x.t >= from && x.t <= to && typeof x.v === "number")
    .map((x) => x.v as number);
  if (values.length < 12) throw new Error(`only ${values.length} hourly readings for tonight`);
  return Math.min(...values);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const dayOfYear = (mmdd: string) => {
  const [m, d] = mmdd.split("-").map(Number) as [number, number];
  return Math.round((Date.UTC(2001, m - 1, d) - Date.UTC(2001, 0, 1)) / 86_400_000);
};

// Mean daily minimum for each calendar day, over a window of nearby days.
export function buildNormals(daily: {
  time: string[];
  temperature_2m_min: (number | null)[];
}): Record<string, number> {
  const byDay = new Map<number, number[]>();
  daily.time.forEach((t, i) => {
    const v = daily.temperature_2m_min[i];
    const mmdd = t.slice(5);
    if (typeof v !== "number" || mmdd === "02-29") return;
    const doy = dayOfYear(mmdd);
    byDay.set(doy, [...(byDay.get(doy) ?? []), v]);
  });

  const normals: Record<string, number> = {};
  for (let doy = 0; doy < 365; doy++) {
    const values: number[] = [];
    for (let off = -NORMAL_WINDOW_DAYS; off <= NORMAL_WINDOW_DAYS; off++) {
      values.push(...(byDay.get((doy + off + 365) % 365) ?? []));
    }
    const date = new Date(Date.UTC(2001, 0, 1 + doy)).toISOString().slice(5, 10);
    normals[date] = Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
  }
  return normals;
}

export function normalFor(normals: Record<string, number>, date: string): number | null {
  const mmdd = date.slice(5);
  return normals[mmdd === "02-29" ? "02-28" : mmdd] ?? null;
}

export function nightItem(
  tonight: string,
  minC: number,
  normalC: number | null,
  result: ColdResult,
  readAt: string,
) {
  return {
    severity: result.severity,
    revisits: revisitsOn(result.severity),
    coldCheck: {
      station: STATION.name,
      minC,
      normalC,
      departure: result.departure,
      basis: result.basis,
      readAt,
      tag: "LIVE",
      source: "Open-Meteo forecast, hourly minimum 18:00 to 09:00 IST",
      normalSource: "Open-Meteo historical data, mean daily minimum 1991 to 2020, 7 day window",
    },
    // The night always runs.
    open: true,
    night: tonight,
  };
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`${url} returned ${res.status}`);
  return (await res.json()) as T;
}

interface Deps {
  s3: S3Client;
  ddb: DynamoDBDocumentClient;
  bucket: string;
  table: string;
}

// Normals are worked out once from 30 years of history and kept in S3.
async function loadNormals(deps: Deps): Promise<Record<string, number>> {
  try {
    const out = await deps.s3.send(new GetObjectCommand({ Bucket: deps.bucket, Key: NORMALS_KEY }));
    return JSON.parse(await out.Body!.transformToString()).normals;
  } catch (err) {
    if ((err as { name?: string }).name !== "NoSuchKey") throw err;
  }
  const params = new URLSearchParams({
    latitude: String(STATION.lat),
    longitude: String(STATION.lng),
    start_date: "1991-01-01",
    end_date: "2020-12-31",
    daily: "temperature_2m_min",
    timezone: "Asia/Kolkata",
  });
  const archive = await getJson<{ daily: Parameters<typeof buildNormals>[0] }>(
    `${ARCHIVE_URL}?${params}`,
  );
  const normals = buildNormals(archive.daily);
  await deps.s3.send(
    new PutObjectCommand({
      Bucket: deps.bucket,
      Key: NORMALS_KEY,
      ContentType: "application/json",
      Body: JSON.stringify({ station: STATION, years: "1991 to 2020", normals }, null, 2),
    }),
  );
  return normals;
}

export function istDate(now: Date): string {
  return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

export async function runColdCheck(deps: Deps, now = new Date()) {
  const tonight = istDate(now);
  const params = new URLSearchParams({
    latitude: String(STATION.lat),
    longitude: String(STATION.lng),
    hourly: "temperature_2m",
    timezone: "Asia/Kolkata",
    forecast_days: "2",
  });
  const forecast = await getJson<{ hourly: Hourly }>(`${FORECAST_URL}?${params}`);
  const minC = tonightMin(forecast.hourly, tonight);
  const normalC = normalFor(await loadNormals(deps), tonight);
  const result = coldRule({ minC, normalC });
  const item = nightItem(tonight, minC, normalC, result, now.toISOString());

  // Update, so a night that has already started keeps its other fields.
  await deps.ddb.send(
    new UpdateCommand({
      TableName: deps.table,
      Key: keys.nightRun(tonight),
      UpdateExpression:
        "SET #type = :type, severity = :severity, revisits = :revisits, coldCheck = :coldCheck, #open = :open, night = :night",
      ExpressionAttributeNames: { "#type": "type", "#open": "open" },
      ExpressionAttributeValues: {
        ":type": "NightRun",
        ":severity": item.severity,
        ":revisits": item.revisits,
        ":coldCheck": item.coldCheck,
        ":open": item.open,
        ":night": item.night,
      },
    }),
  );
  return item;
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
    bucket,
    table,
  };
}

// Lambda entry point. Runs daily at 18:00 IST once Lambda is available.
export const handler = async () => {
  const item = await runColdCheck(defaultDeps());
  console.log(JSON.stringify({ coldCheck: item }));
  return item;
};

// Local run: RAW_BUCKET=... TABLE_NAME=... pnpm coldcheck
if (process.argv[1]?.endsWith("coldcheck/handler.ts")) {
  handler().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
