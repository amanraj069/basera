// Fills the end to end test table from the real table: every shelter, the
// latest free beds estimate for each one and the latest cold check, all
// copied under tonight's date. Clears old reports and rate counters first,
// so every test run starts from the same count. Refuses any table whose
// name does not end in -test.
//
// Usage: pnpm seed:test

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { BatchWriteCommand, DynamoDBDocumentClient, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { nightOf } from "../shared/geo";
import { keys } from "../shared/keys";
import { CARETAKER_SHELTERS } from "../shared/night";

export function assertTestTable(name: string | undefined): string {
  if (!name || !name.endsWith("-test")) throw new Error(`refusing to seed ${name ?? "nothing"}`);
  return name;
}

type Item = Record<string, unknown>;

async function scan(ddb: DynamoDBDocumentClient, table: string, filter?: string, values?: Item) {
  const items: Item[] = [];
  let start: Item | undefined;
  do {
    const out = await ddb.send(
      new ScanCommand({
        TableName: table,
        FilterExpression: filter,
        ExpressionAttributeNames: filter ? { "#type": "type" } : undefined,
        ExpressionAttributeValues: values,
        ExclusiveStartKey: start,
      }),
    );
    items.push(...(out.Items ?? []));
    start = out.LastEvaluatedKey;
  } while (start);
  return items;
}

async function write(ddb: DynamoDBDocumentClient, table: string, requests: Item[]) {
  for (let i = 0; i < requests.length; i += 25) {
    let batch = requests.slice(i, i + 25);
    while (batch.length > 0) {
      const out = await ddb.send(new BatchWriteCommand({ RequestItems: { [table]: batch } }));
      batch = (out.UnprocessedItems?.[table] ?? []) as Item[];
    }
  }
}

export async function seedTestTable(log = console.log) {
  const source = process.env.TABLE_NAME!;
  const target = assertTestTable(process.env.TEST_TABLE_NAME);
  const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: "ap-south-1" }), {
    marshallOptions: { removeUndefinedValues: true },
  });
  const night = nightOf(new Date());

  // Start clean: drop everything in the test table.
  const old = await scan(ddb, target);
  await write(
    ddb,
    target,
    old.map((i) => ({ DeleteRequest: { Key: { PK: i.PK, SK: i.SK } } })),
  );

  const shelters = await scan(ddb, source, "#type = :t", { ":t": "Shelter" });
  const beds = await scan(ddb, source, "#type = :t", { ":t": "FreeBeds" });
  const latestBeds = new Map<string, Item>();
  for (const b of beds) {
    const prev = latestBeds.get(b.code as string);
    if (!prev || (b.date as string) > (prev.date as string)) latestBeds.set(b.code as string, b);
  }
  // The most recent cold check, whichever night it was for.
  const runs = await scan(ddb, source, "#type = :t", { ":t": "NightRun" });
  const coldCheck = runs.sort((a, b) => String(b.night).localeCompare(String(a.night)))[0];

  const puts: Item[] = [
    ...shelters,
    ...[...latestBeds.values()].map((b) => ({
      ...b,
      ...keys.freeBeds(b.code as string, night),
      date: night,
    })),
    // Only the cold check is copied, never a run.
    ...(coldCheck
      ? [
          {
            ...keys.nightRun(night),
            type: "NightRun",
            night,
            severity: coldCheck.severity,
            revisits: coldCheck.revisits,
            coldCheck: coldCheck.coldCheck,
            open: true,
          },
        ]
      : []),
    ...Object.entries(CARETAKER_SHELTERS).map(([u, shelter]) => ({ ...keys.user(u), shelter })),
  ];
  await write(
    ddb,
    target,
    puts.map((Item) => ({ PutRequest: { Item } })),
  );
  log(
    `seeded ${target} for ${night}: ${shelters.length} shelters, ${latestBeds.size} free beds, cold check ${coldCheck ? "copied" : "missing"}`,
  );
}

if (process.argv[1]?.endsWith("seed-test-table.ts")) {
  seedTestTable().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
