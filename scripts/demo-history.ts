// Plays SIMULATED nights for past dates on the real state machine, so the
// history pages and the replay have something to show in a demo. Every report
// it files is tagged SIMULATED and sits at a public place in Delhi. The script
// answers as the seeded officer, crews and caretaker through the decision API,
// the same path the screens use, so nobody counts as sheltered without a
// caretaker's bed given. It never touches a night that already has a run, and
// never tonight. Needs `pnpm worker` running.
//
// Usage: pnpm demo:history 2026-12-15 2026-12-16

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
} from "@aws-sdk/lib-dynamodb";
import { DescribeExecutionCommand, SFNClient, StartExecutionCommand } from "@aws-sdk/client-sfn";
import { nightOf, roundPoint } from "../shared/geo";
import { keys } from "../shared/keys";
import type { RefusalReason } from "../shared/night";
import { route as decide } from "../functions/decide/handler";

const REGION = "ap-south-1";
const table = process.env.TABLE_NAME!;
const machine = process.env.STATE_MACHINE_ARN!;
const sfn = new SFNClient({ region: REGION });
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }), {
  marshallOptions: { removeUndefinedValues: true },
});
const started = Date.now();
const say = (msg: string) =>
  console.log(`${String(Math.round((Date.now() - started) / 1000)).padStart(4)}s  ${msg}`);

type Plan = "shelter" | "refuse" | "doctor" | "silent";
interface Spot {
  lat: number;
  lng: number;
  people: number;
  note: string;
  plan: Plan;
  reason?: RefusalReason;
}

// Public places only. No person is described.
const PLACES = {
  isbt: { lat: 28.66762, lng: 77.22796, note: "near the ISBT exit gate" },
  jama: { lat: 28.65072, lng: 77.23341, note: "steps of gate 1" },
  ndls: { lat: 28.64306, lng: 77.21971, note: "Paharganj side entry" },
  nizam: { lat: 28.58872, lng: 77.25334, note: "outside the parking" },
  cp: { lat: 28.63041, lng: 77.21523, note: "by the temple on Baba Kharak Singh Marg" },
  aiims: { lat: 28.56722, lng: 77.21004, note: "under the flyover, gate 1 side" },
  olddelhi: { lat: 28.66101, lng: 77.22772, note: "station forecourt, left of the entry" },
  yamuna: { lat: 28.66402, lng: 77.23705, note: "footpath near the ghat road" },
};

// Three different nights, cycled over the dates given.
const NIGHTS: { severity: "mild" | "cold" | "severe"; spots: Spot[] }[] = [
  {
    severity: "cold",
    spots: [
      { ...PLACES.isbt, people: 3, plan: "shelter" },
      { ...PLACES.olddelhi, people: 2, plan: "shelter" },
      { ...PLACES.cp, people: 1, plan: "refuse", reason: "belongings" },
      { ...PLACES.aiims, people: 2, plan: "shelter" },
      { ...PLACES.nizam, people: 1, plan: "doctor" },
    ],
  },
  {
    severity: "severe",
    spots: [
      { ...PLACES.yamuna, people: 4, plan: "shelter" },
      { ...PLACES.jama, people: 2, plan: "refuse", reason: "theft_fear" },
      { ...PLACES.ndls, people: 2, plan: "shelter" },
      { ...PLACES.cp, people: 2, plan: "shelter" },
      { ...PLACES.aiims, people: 1, plan: "silent" },
      { ...PLACES.nizam, people: 3, plan: "shelter" },
    ],
  },
  {
    severity: "mild",
    spots: [
      { ...PLACES.isbt, people: 2, plan: "shelter" },
      { ...PLACES.jama, people: 1, plan: "refuse", reason: "theft_fear" },
      { ...PLACES.ndls, people: 1, plan: "shelter" },
      { ...PLACES.nizam, people: 2, plan: "shelter" },
    ],
  },
];

const as = (username: string, group: string) => ({
  rawPath: "/decisions",
  requestContext: {
    http: { method: "POST" },
    authorizer: { jwt: { claims: { username, "cognito:groups": [group] } } },
  },
});

async function answer(
  user: string,
  group: string,
  key: string,
  outcome: string,
  reason?: RefusalReason,
) {
  const res = await decide(
    { ddb, sfn, table, now: () => new Date() },
    { ...as(user, group), body: JSON.stringify({ key, outcome, reason }) },
  );
  say(`  ${user.padEnd(10)} ${outcome}${reason ? ` (${reason})` : ""}  -> ${res.statusCode}`);
}

async function nightItems(night: string) {
  const out = await ddb.send(
    new QueryCommand({
      TableName: table,
      KeyConditionExpression: "PK = :pk",
      ExpressionAttributeValues: { ":pk": `NIGHT#${night}` },
    }),
  );
  return out.Items ?? [];
}

// The harvest only saves an estimate for the day it ran. A past night gets the
// latest real estimate for each shelter, still tagged ESTIMATE, the same way
// the test table is seeded. Without it the plan has no shelter to pick.
async function carryBeds(night: string) {
  const beds: Record<string, unknown>[] = [];
  let from: Record<string, unknown> | undefined;
  do {
    const page = await ddb.send(
      new ScanCommand({
        TableName: table,
        FilterExpression: "#t = :t",
        ExpressionAttributeNames: { "#t": "type" },
        ExpressionAttributeValues: { ":t": "FreeBeds" },
        ExclusiveStartKey: from,
      }),
    );
    beds.push(...(page.Items ?? []));
    from = page.LastEvaluatedKey;
  } while (from);
  const latest = new Map<string, Record<string, unknown>>();
  for (const b of beds) {
    const prev = latest.get(b.code as string);
    if (!prev || (b.date as string) > (prev.date as string)) latest.set(b.code as string, b);
  }
  for (const b of latest.values()) {
    await ddb.send(
      new PutCommand({
        TableName: table,
        Item: { ...b, ...keys.freeBeds(b.code as string, night), date: night, tag: "ESTIMATE" },
      }),
    );
  }
  say(`  carried ${latest.size} free bed estimates to ${night}`);
}

async function play(night: string, n: number) {
  const { severity, spots } = NIGHTS[n % NIGHTS.length]!;
  if ((await nightItems(night)).length > 0) {
    say(`${night} already has a night saved. Left alone.`);
    return;
  }
  say(`${night}, ${severity}, ${spots.length} SIMULATED reports`);
  await carryBeds(night);
  const now = new Date();
  const ids = spots.map((_, i) => `sim-${night}-${i + 1}`);
  for (const [i, p] of spots.entries()) {
    await ddb.send(
      new PutCommand({
        TableName: table,
        Item: {
          ...keys.report(night, ids[i]!),
          type: "Report",
          id: ids[i],
          night,
          exactLat: p.lat,
          exactLng: p.lng,
          note: p.note,
          ...roundPoint(p),
          people: p.people,
          status: "new",
          tag: "SIMULATED",
          createdAt: now.toISOString(),
          ttl: Math.floor(now.getTime() / 1000) + 48 * 3600,
        },
      }),
    );
  }
  const run = await sfn.send(
    new StartExecutionCommand({
      stateMachineArn: machine,
      name: `demo-${night}-${Date.now()}`,
      input: JSON.stringify({ table, demo: true, severity, night, vans: 2 }),
    }),
  );
  const answered = new Set<string>();
  let status = "RUNNING";
  while (status === "RUNNING") {
    await new Promise((r) => setTimeout(r, 2000));
    status = (await sfn.send(new DescribeExecutionCommand({ executionArn: run.executionArn })))
      .status!;
    if (Date.now() - started > 25 * 60_000) throw new Error("took over 25 minutes");
    for (const i of await nightItems(night)) {
      const key = i.awaitKey as string | undefined;
      if (!key || answered.has(key)) continue;
      answered.add(key);
      if (i.awaitKind === "approval") await answer("officer1", "officer", key, "approved");
      else if (i.awaitKind === "accept") await answer(i.crew as string, "crew", key, "accepted");
      else if (i.awaitKind === "atstop") {
        const who = spots[ids.findIndex((id) => (i.reportIds as string[]).includes(id))]!;
        if (who.plan === "shelter") await answer(i.crew as string, "crew", key, "picked_up");
        if (who.plan === "doctor") await answer(i.crew as string, "crew", key, "medical");
        if (who.plan === "refuse")
          await answer(i.crew as string, "crew", key, "refused", who.reason ?? "theft_fear");
        // A silent stop is left for the timeout, which escalates it.
      } else if (i.awaitKind === "confirm") {
        // The one seeded caretaker stands in at whichever shelter was planned.
        const code = (i.shelter as { code: string }).code;
        await ddb.send(
          new PutCommand({ TableName: table, Item: { ...keys.user("caretaker1"), shelter: code } }),
        );
        await answer("caretaker1", "caretaker", key, "bed_given");
      }
    }
  }
  const meta = (await ddb.send(new GetCommand({ TableName: table, Key: keys.nightRun(night) })))
    .Item;
  say(`${night} ${status}  ${JSON.stringify(meta?.outcome)} ${meta?.outcomeTag}`);
}

async function main() {
  const nights = process.argv.slice(2).filter((a) => /^\d{4}-\d{2}-\d{2}$/.test(a));
  const tonight = nightOf(new Date());
  if (nights.length === 0) throw new Error("give one or more past dates, like 2026-12-15");
  if (nights.some((n) => n >= tonight)) throw new Error("past dates only, tonight is left alone");
  // The caretaker account is moved between shelters while the nights play.
  const caretaker = (
    await ddb.send(new GetCommand({ TableName: table, Key: keys.user("caretaker1") }))
  ).Item;
  try {
    for (const [n, night] of nights.entries()) await play(night, n);
  } finally {
    if (caretaker) await ddb.send(new PutCommand({ TableName: table, Item: caretaker }));
    say("caretaker1 is back at its own shelter");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
