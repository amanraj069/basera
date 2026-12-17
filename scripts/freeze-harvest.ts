// Saves the Delhi shelter board occupancy pages to S3 once, so every later
// step reads the same frozen copy. Contact names, phones and emails are
// removed before anything is written.
//
// Usage: AWS_PROFILE=basera RAW_BUCKET=<bucket> pnpm freeze [--local <dir>] [--limit <n>]

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

export const SOURCE_BASE = "https://www.delhishelterboard.in/occupancy-report/";
const USER_AGENT = "Mozilla/5.0 (compatible; shelter-data-archiver)";
const REQUEST_GAP_MS = 1000;
const REGION = "ap-south-1";

// Detail page rows whose value names or reaches a person.
const CONTACT_LABEL = /person|mobile|contact|email|caretaker/i;
// Indian mobile numbers, with or without a +91 or 0 prefix.
const PHONE = /(?<![\d.])(?:\+?91[\s-]?|0)?[6-9]\d{9}(?![\d.])/g;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const REMOVED = "[removed]";

export function listShelterIds(indexHtml: string): number[] {
  const ids = new Set<number>();
  for (const m of indexHtml.matchAll(/ns-detail\.php\?nsid=(\d+)/g)) {
    ids.add(Number(m[1]));
  }
  return [...ids].sort((a, b) => a - b);
}

export function redactDetailPage(html: string): string {
  const row = /(<tr[^>]*>\s*<td>)([^<]*)(<\/td>\s*<td>)([\s\S]*?)(<\/td>\s*<\/tr>)/g;
  const out = html.replace(row, (whole, open, label: string, mid, _value, close) =>
    CONTACT_LABEL.test(label) ? `${open}${label}${mid}${REMOVED}${close}` : whole,
  );
  return scrubLeftovers(out);
}

export function redactIndexPage(html: string): string {
  // Each shelter has a hidden popup table of contact people and numbers.
  const contactTable =
    /<table[^>]*>\s*<tr><th>&nbsp;<\/th><th>Name<\/th><th>Contact Person<\/th><th>Contact No\.<\/th><\/tr>[\s\S]*?<\/table>/g;
  return scrubLeftovers(html.replace(contactTable, `<table><tr><td>${REMOVED}</td></tr></table>`));
}

function scrubLeftovers(html: string): string {
  return html.replace(PHONE, REMOVED).replace(EMAIL, REMOVED);
}

export function hasContactLeft(html: string): boolean {
  return new RegExp(PHONE.source).test(html) || new RegExp(EMAIL.source).test(html);
}

// Nightly head counts on a detail page, one per night in the 30 day chart.
export function countNights(detailHtml: string): number {
  return [...detailHtml.matchAll(/title="Night\s+\d+"/g)].length;
}

export function shelterCode(detailHtml: string): string | null {
  const m = detailHtml.match(/<td>\s*NS Code\s*<\/td>\s*<td>\s*([^&<\s]+)/);
  return m?.[1] ?? null;
}

// Date in India, used as the folder name for this freeze.
export function istDate(now: Date): string {
  return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

export function rawKey(date: string, name: string): string {
  return `raw/delhishelterboard/${date}/${name}`;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchText(url: string): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": USER_AGENT },
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      if (attempt >= 3) throw new Error(`${url} failed`, { cause: err });
      await sleep(attempt * 2000);
    }
  }
}

function parseArgs(argv: string[]) {
  const get = (flag: string) => {
    const i = argv.indexOf(flag);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const limit = get("--limit");
  return { local: get("--local"), limit: limit ? Number(limit) : undefined };
}

async function main() {
  const bucket = process.env.RAW_BUCKET;
  if (!bucket) throw new Error("Set RAW_BUCKET to the BaseraData RawBucketName output");
  const { local, limit } = parseArgs(process.argv.slice(2));

  const s3 = new S3Client({ region: REGION });
  const fetchedAt = new Date();
  const date = istDate(fetchedAt);
  if (local) await mkdir(local, { recursive: true });

  const save = async (name: string, body: string, type = "text/html; charset=utf-8") => {
    if (hasContactLeft(body)) throw new Error(`${name} still has contact details, not saved`);
    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: rawKey(date, name),
        Body: body,
        ContentType: type,
      }),
    );
    if (local) await writeFile(join(local, name), body);
  };

  const indexHtml = await fetchText(SOURCE_BASE);
  await save("index.html", redactIndexPage(indexHtml));
  let ids = listShelterIds(indexHtml);
  if (limit) ids = ids.slice(0, limit);
  console.log(`index saved, ${ids.length} shelters listed`);

  const shelters: { nsid: number; code: string | null; nights: number; url: string }[] = [];
  const failed: { nsid: number; error: string }[] = [];
  for (const nsid of ids) {
    await sleep(REQUEST_GAP_MS);
    const url = `${SOURCE_BASE}ns-detail.php?nsid=${nsid}`;
    try {
      const html = redactDetailPage(await fetchText(url));
      await save(`ns-${nsid}.html`, html);
      shelters.push({ nsid, code: shelterCode(html), nights: countNights(html), url });
    } catch (err) {
      failed.push({ nsid, error: String((err as Error).cause ?? err) });
      console.error(`nsid ${nsid} failed: ${String(err)}`);
    }
  }

  const nightRows = shelters.reduce((sum, s) => sum + s.nights, 0);
  const manifest = {
    source: SOURCE_BASE,
    fetchedAt: fetchedAt.toISOString(),
    redacted: "contact names, phone numbers and emails removed before saving",
    shelterCount: shelters.length,
    nightRows,
    failed,
    shelters,
  };
  await save("manifest.json", JSON.stringify(manifest, null, 2) + "\n", "application/json");

  console.log(
    `saved s3://${bucket}/${rawKey(date, "")} shelters=${shelters.length} nightRows=${nightRows} failed=${failed.length}`,
  );
}

if (process.argv[1]?.endsWith("freeze-harvest.ts")) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
