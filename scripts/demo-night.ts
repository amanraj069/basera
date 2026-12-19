// Plays one demo night on the real state machine, in the basera-test table.
// Four SIMULATED reports at public places in Delhi. The script then answers
// as the officer, the crews and a caretaker through the decision API:
//   ISBT Kashmere Gate   picked up, bed given              sheltered
//   Jama Masjid          refused (theft fear)              revisited on a severe night
//   New Delhi station    needs a doctor                    medical handoff
//   Nizamuddin station   nobody answers                    escalated by the timeout
// Then it checks the tally. Needs `pnpm worker` running.
//
// Usage: pnpm demo:night --severe    or    pnpm demo:night --mild

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import { DescribeExecutionCommand, SFNClient, StartExecutionCommand } from "@aws-sdk/client-sfn";
import { nightOf, roundPoint } from "../shared/geo";
import { keys } from "../shared/keys";
import type { RefusalReason } from "../shared/night";
import { route as decide } from "../functions/decide/handler";
import { assertTestTable, seedTestTable } from "./seed-test-table";

const REGION = "ap-south-1";
const severity = process.argv.includes("--mild") ? "mild" : "severe";
const table = assertTestTable(process.env.TEST_TABLE_NAME);
const machine = process.env.STATE_MACHINE_ARN!;
const sfn = new SFNClient({ region: REGION });
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }), {
  marshallOptions: { removeUndefinedValues: true },
});
const started = Date.now();
const say = (msg: string) =>
  console.log(`${String(Math.round((Date.now() - started) / 1000)).padStart(4)}s  ${msg}`);

type Plan = "shelter" | "refuse" | "doctor" | "silent";
const PEOPLE = [
  {
    id: "sim-a",
    lat: 28.66762,
    lng: 77.22796,
    people: 2,
    note: "near the ISBT exit gate",
    plan: "shelter" as Plan,
  },
  {
    id: "sim-b",
    lat: 28.65072,
    lng: 77.23341,
    people: 1,
    note: "steps of gate 1",
    plan: "refuse" as Plan,
  },
  {
    id: "sim-c",
    lat: 28.64306,
    lng: 77.21971,
    people: 3,
    note: "Paharganj side entry",
    plan: "doctor" as Plan,
  },
  {
    id: "sim-d",
    lat: 28.58872,
    lng: 77.25334,
    people: 1,
    note: "outside the parking",
    plan: "silent" as Plan,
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
  say(`${user.padEnd(10)} ${outcome}${reason ? ` (${reason})` : ""}  -> ${res.statusCode}  ${key}`);
  return res.statusCode;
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

// DynamoDB does not keep the order of map keys, so compare key by key.
function sameNumbers(a: Record<string, number>, b: Record<string, number>) {
  return (
    Object.keys(b).every((k) => a?.[k] === b[k]) &&
    Object.keys(a ?? {}).length === Object.keys(b).length
  );
}

// caretaker1 as seeded, before the run moves the account between shelters.
let home: Record<string, unknown> | undefined;

async function main() {
  const night = nightOf(new Date());
  say(`demo night ${night}, ${severity}, table ${table}`);
  await seedTestTable((m) => say(m));
  home = (await ddb.send(new GetCommand({ TableName: table, Key: keys.user("caretaker1") }))).Item;

  // The test table is fresh, so only this run's items exist tonight.
  for (const i of await nightItems(night)) {
    if (i.SK !== "META")
      await ddb.send(new DeleteCommand({ TableName: table, Key: { PK: i.PK, SK: i.SK } }));
  }
  const now = new Date();
  for (const p of PEOPLE) {
    await ddb.send(
      new PutCommand({
        TableName: table,
        Item: {
          ...keys.report(night, p.id),
          type: "Report",
          id: p.id,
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
  say(`filed ${PEOPLE.length} SIMULATED reports`);

  const run = await sfn.send(
    new StartExecutionCommand({
      stateMachineArn: machine,
      name: `demo-${severity}-${Date.now()}`,
      input: JSON.stringify({ table, demo: true, severity, night }),
    }),
  );
  say(`started ${run.executionArn!.split(":").slice(-1)[0]}`);

  const answered = new Set<string>();
  let status = "RUNNING";
  while (status === "RUNNING") {
    await new Promise((r) => setTimeout(r, 2000));
    status = (await sfn.send(new DescribeExecutionCommand({ executionArn: run.executionArn })))
      .status!;
    if (Date.now() - started > 10 * 60_000) throw new Error("demo took over 10 minutes");

    for (const i of await nightItems(night)) {
      const key = i.awaitKey as string | undefined;
      if (!key || answered.has(key)) continue;
      answered.add(key);
      if (i.awaitKind === "approval") await answer("officer1", "officer", key, "approved");
      else if (i.awaitKind === "accept") await answer(i.crew as string, "crew", key, "accepted");
      else if (i.awaitKind === "atstop") {
        const who = PEOPLE.find((p) => (i.reportIds as string[]).includes(p.id))!;
        if (who.plan === "shelter") await answer(i.crew as string, "crew", key, "picked_up");
        if (who.plan === "doctor") await answer(i.crew as string, "crew", key, "medical");
        if (who.plan === "refuse") {
          await answer(
            i.crew as string,
            "crew",
            key,
            "refused",
            i.revisit ? "belongings" : "theft_fear",
          );
          // A second answer to the same wait must be refused.
          const again = await answer(i.crew as string, "crew", key, "picked_up");
          if (again !== 409) throw new Error("a repeat answer was not refused");
        }
        if (who.plan === "silent")
          say(`crew stays silent at van ${i.van} stop ${i.stop}, waiting for the timeout`);
      } else if (i.awaitKind === "confirm") {
        const code = (i.shelter as { code: string }).code;
        await ddb.send(
          new PutCommand({ TableName: table, Item: { ...keys.user("caretaker1"), shelter: code } }),
        );
        await answer("caretaker1", "caretaker", key, "bed_given");
      }
    }
  }
  say(`execution ${status}`);
  if (status !== "SUCCEEDED") throw new Error(`the run ended ${status}`);

  const items = await nightItems(night);
  const meta = (await ddb.send(new GetCommand({ TableName: table, Key: keys.nightRun(night) })))
    .Item!;
  const stops = items.filter((i) => i.type === "Stop");
  console.log("\nstops");
  for (const s of stops) {
    const who = PEOPLE.find((p) => (s.reportIds as string[]).includes(p.id))!;
    console.log(
      `  van ${s.van} stop ${s.stop}${s.revisit ? " revisit" : "        "}  ${String(s.state).padEnd(15)} ${String(s.refusalReason ?? "").padEnd(11)} ${who.note}  -> ${s.shelter?.name ?? "no shelter"}`,
    );
  }
  console.log("\noutcome (people)", JSON.stringify(meta.outcome), meta.outcomeTag);
  for (const h of items.filter((i) => i.type === "Hotspot")) {
    console.log(`  hotspot ${h.zone}  ${h.reason}  refusals ${h.refusals}  people ${h.people}`);
  }

  // The crew briefing, written by the worker once each van was accepted.
  const briefings = items
    .filter((i) => i.type === "Van" && i.runId === meta.runId)
    .map((v) => ({ van: v.van as number, b: v.briefing as Record<string, unknown> | undefined }));
  console.log("\nbriefings");
  for (const { van, b } of briefings) {
    console.log(
      `  van ${van}  ${b ? `${b.source}, ${b.tag}${b.why ? `, ${b.why}` : ""}` : "none"}`,
    );
    if (b) console.log(`    ${b.text}`);
  }
  const twoAm = (t: unknown) => /(2|२|दो)\s*बजे/.test(String(t ?? ""));
  const written = briefings.filter((x) => x.b);

  const states = (plan: Plan) =>
    stops
      .filter((s) => (s.reportIds as string[]).includes(PEOPLE.find((p) => p.plan === plan)!.id))
      .map((s) => `${s.revisit ? "revisit:" : ""}${s.state}`)
      .sort();
  const expect: [string, boolean][] = [
    ["one stop sheltered", states("shelter").join() === "sheltered"],
    ["one medical handoff", states("doctor").join() === "medical"],
    ["one stop escalated", states("silent").join() === "escalated"],
    severity === "severe"
      ? ["refused, then revisited", states("refuse").join() === "revisit:refused,revisit_queued"]
      : ["refused, no revisit", states("refuse").join() === "refused"],
    [
      "every accepted van has a briefing with audio",
      written.length > 0 && written.every((x) => Boolean(x.b!.audioKey)),
    ],
    severity === "severe"
      ? ["severe briefing names the 2 AM revisit", written.every((x) => twoAm(x.b!.text))]
      : [
          "mild briefing has no revisit",
          written.every((x) => !twoAm(x.b!.text) && !/दोबारा/.test(String(x.b!.text))),
        ],
    [
      "tally matches",
      sameNumbers(meta.outcome, {
        sheltered: 2,
        refused: 1,
        medical: 3,
        escalated: 1,
        revisits: severity === "severe" ? 1 : 0,
        revisitsSheltered: 0,
        stops: 4,
        people: 7,
      }),
    ],
  ];
  console.log("");
  for (const [what, ok] of expect) console.log(`  ${ok ? "PASS" : "FAIL"}  ${what}`);
  if (expect.some(([, ok]) => !ok)) throw new Error("the demo night did not end as expected");
}

// The run stands caretaker1 in at each stop's shelter. Put the account back
// at its own shelter afterwards, whether the run passed or not.
async function withCaretakerRestored(run: () => Promise<void>) {
  try {
    await run();
  } finally {
    if (home) await ddb.send(new PutCommand({ TableName: table, Item: home }));
  }
}

withCaretakerRestored(main).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
