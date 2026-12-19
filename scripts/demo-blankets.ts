// Plays a SIMULATED Blanket Run for tonight, so the board and the honours
// board have something to show in a demo. It goes through the same API the
// screens use: a caretaker asks, a volunteer claims, picks up and delivers.
// Only seeded accounts and seeded SIMULATED stock are used, and a shelter
// never receives more than was asked. It leaves no gift, because a gift is
// tagged LIVE and must come from a real phone.
//
// Usage: pnpm demo:blankets

import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import type { BlanketItem } from "../shared/blankets";
import { nightOf } from "../shared/geo";
import { keys } from "../shared/keys";
import { defaultDeps, route } from "../functions/blankets/handler";
import { listBundles } from "../functions/blankets/store";

const table = process.env.TABLE_NAME!;
const deps = defaultDeps(table);
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: "ap-south-1" }));
const say = (m: string) => console.log(m);

async function call(user: string, group: string, method: string, path: string, body?: unknown) {
  const res = await route(deps, {
    rawPath: path,
    body: body === undefined ? null : JSON.stringify(body),
    requestContext: {
      http: { method },
      authorizer: { jwt: { claims: { username: user, "cognito:groups": [group] } } },
    },
  });
  return { status: res.statusCode, data: JSON.parse(res.body) as Record<string, unknown> };
}

// Public places the asks are placed near. The shelters themselves are real.
const NEAR = [
  { lat: 28.66762, lng: 77.22796, asks: { blanket: 40, jacket: 16 } },
  { lat: 28.63041, lng: 77.21523, asks: { blanket: 30, jacket: 12 } },
  { lat: 28.58872, lng: 77.25334, asks: { blanket: 30, jacket: 10 } },
];
// How many bundles each simulated carrier should have delivered in all. A
// rerun only carries what is still missing.
const CARRIES: [string, number][] = [
  ["volunteer1", 3],
  ["volunteer2", 2],
  ["volunteer3", 3],
  ["volunteer4", 2],
  ["volunteer5", 1],
];

async function shelters() {
  const out: { code: string; name: string; lat: number; lng: number }[] = [];
  let from: Record<string, unknown> | undefined;
  do {
    const page = await ddb.send(
      new ScanCommand({
        TableName: table,
        FilterExpression: "#t = :t",
        ExpressionAttributeNames: { "#t": "type" },
        ExpressionAttributeValues: { ":t": "Shelter" },
        ExclusiveStartKey: from,
      }),
    );
    for (const s of page.Items ?? [])
      if (typeof s.lat === "number" && typeof s.lng === "number")
        out.push(s as (typeof out)[number]);
    from = page.LastEvaluatedKey;
  } while (from);
  return out;
}

async function main() {
  const night = nightOf(new Date());
  const all = await shelters();
  const caretaker = (
    await ddb.send(new GetCommand({ TableName: table, Key: keys.user("caretaker1") }))
  ).Item;
  const used = new Set<string>();
  try {
    // The one seeded caretaker stands in at each shelter to place its ask.
    for (const spot of NEAR) {
      const s = all
        .filter((x) => !used.has(x.code))
        .sort(
          (a, b) =>
            Math.hypot(a.lat - spot.lat, a.lng - spot.lng) -
            Math.hypot(b.lat - spot.lat, b.lng - spot.lng),
        )[0]!;
      used.add(s.code);
      await ddb.send(
        new PutCommand({ TableName: table, Item: { ...keys.user("caretaker1"), shelter: s.code } }),
      );
      for (const [item, asked] of Object.entries(spot.asks)) {
        if (!asked) continue;
        const r = await call("caretaker1", "caretaker", "POST", "/blankets/ask", { item, asked });
        // No caretaker placed this ask, so it must not read as LIVE.
        if (r.status === 200)
          await ddb.send(
            new UpdateCommand({
              TableName: table,
              Key: keys.need(night, s.code, item as BlanketItem),
              UpdateExpression: "SET #tag = :sim",
              ExpressionAttributeNames: { "#tag": "tag" },
              ExpressionAttributeValues: { ":sim": "SIMULATED" },
            }),
          );
        say(`${s.name} asks for ${asked} ${item}s -> ${r.status}`);
      }
    }
  } finally {
    if (caretaker) await ddb.send(new PutCommand({ TableName: table, Item: caretaker }));
    say("caretaker1 is back at its own shelter");
  }

  const before = await listBundles(deps);
  for (const [user, target] of CARRIES) {
    const have = before.filter((b) => b.status === "DELIVERED" && b.volunteer === user).length;
    for (let n = have; n < target; n++) {
      const run = await call(user, "volunteer", "GET", "/blankets/run");
      if (run.data.mine) throw new Error(`${user} already holds a bundle. Finish it first.`);
      const points = run.data.points as {
        id: string;
        bundles: { id: string; status: string; size: number; item: string }[];
      }[];
      // Take the first waiting bundle that some shelter still has room for.
      let done = false;
      for (const p of points) {
        for (const b of p.bundles.filter((x) => x.status === "AVAILABLE")) {
          const c = await call(user, "volunteer", "POST", "/blankets/claim", {
            point: p.id,
            bundle: b.id,
          });
          if (c.status !== 200) continue;
          await call(user, "volunteer", "POST", "/blankets/pickup", {});
          const d = await call(user, "volunteer", "POST", "/blankets/deliver");
          say(`${user} carried ${b.size} ${b.item}s from ${p.id} -> ${d.status}`);
          done = true;
          break;
        }
        if (done) break;
      }
      if (!done) say(`${user} found no bundle a shelter still has room for`);
    }
  }
  const board = await route(deps, {
    rawPath: "/blankets",
    requestContext: { http: { method: "GET" } },
  });
  const out = JSON.parse(board.body) as { totals: unknown; honours: { carriers: unknown } };
  say(`totals ${JSON.stringify(out.totals)}`);
  say(`carriers ${JSON.stringify(out.honours.carriers)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
