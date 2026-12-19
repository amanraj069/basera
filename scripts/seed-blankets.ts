// Seeds Blanket Run for the demo: collection points and their starting
// bundles, all tagged SIMULATED because no public source lists real
// donations. Points sit at well known public places, rounded to 3 decimals.
// Asks are not seeded here. A caretaker sets them, and they are LIVE.
//
// A bundle that already exists is left as it is, so a rerun never undoes a
// delivery. Pass --reset to put every bundle back to waiting.
//
// Usage: pnpm seed:blankets            uses TABLE_NAME
//        pnpm seed:blankets --test     uses TEST_TABLE_NAME

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import { keys } from "../shared/keys";
import type { BlanketItem } from "../shared/blankets";

export const POINTS = [
  {
    id: "kashmere-gate",
    name: "Kashmere Gate",
    nameHi: "कश्मीरी गेट",
    landmark: "near the bus terminal gate",
    lat: 28.668,
    lng: 77.229,
  },
  {
    id: "nizamuddin",
    name: "Nizamuddin",
    nameHi: "निज़ामुद्दीन",
    landmark: "near the railway station entry",
    lat: 28.589,
    lng: 77.253,
  },
  {
    id: "connaught-place",
    name: "Connaught Place",
    nameHi: "कनॉट प्लेस",
    landmark: "inner circle, near the central park gate",
    lat: 28.632,
    lng: 77.22,
  },
] as const;

export const BUNDLES: { point: string; id: string; item: BlanketItem; size: number }[] = [
  { point: "kashmere-gate", id: "kg-1", item: "blanket", size: 10 },
  { point: "kashmere-gate", id: "kg-2", item: "blanket", size: 10 },
  { point: "kashmere-gate", id: "kg-3", item: "jacket", size: 6 },
  { point: "nizamuddin", id: "nz-1", item: "blanket", size: 12 },
  { point: "nizamuddin", id: "nz-2", item: "jacket", size: 8 },
  { point: "connaught-place", id: "cp-1", item: "blanket", size: 8 },
  { point: "connaught-place", id: "cp-2", item: "blanket", size: 5 },
  { point: "kashmere-gate", id: "kg-4", item: "blanket", size: 8 },
  { point: "kashmere-gate", id: "kg-5", item: "jacket", size: 5 },
  { point: "kashmere-gate", id: "kg-6", item: "blanket", size: 6 },
  { point: "nizamuddin", id: "nz-3", item: "blanket", size: 10 },
  { point: "nizamuddin", id: "nz-4", item: "jacket", size: 4 },
  { point: "connaught-place", id: "cp-3", item: "blanket", size: 12 },
  { point: "connaught-place", id: "cp-4", item: "jacket", size: 6 },
  { point: "connaught-place", id: "cp-5", item: "blanket", size: 4 },
];

export function seedItems() {
  return [
    ...POINTS.map((p) => ({
      ...keys.point(p.id),
      type: "CollectionPoint",
      ...p,
      tag: "SIMULATED",
    })),
    ...BUNDLES.map((b) => ({
      ...keys.bundle(b.point, b.id),
      type: "Bundle",
      ...b,
      status: "AVAILABLE",
      tag: "SIMULATED",
    })),
  ];
}

async function main() {
  const table = process.argv.includes("--test")
    ? process.env.TEST_TABLE_NAME
    : process.env.TABLE_NAME;
  if (!table) throw new Error("Set TABLE_NAME, see pnpm env:write");
  const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: "ap-south-1" }));
  const reset = process.argv.includes("--reset");
  let added = 0;
  for (const item of seedItems()) {
    try {
      await ddb.send(
        new PutCommand({
          TableName: table,
          Item: item,
          ConditionExpression: reset ? undefined : "attribute_not_exists(PK)",
        }),
      );
      added++;
    } catch (e) {
      if ((e as { name?: string }).name !== "ConditionalCheckFailedException") throw e;
    }
  }
  console.log(
    `${added} of ${POINTS.length + BUNDLES.length} points and bundles written in ${table}`,
  );
}

if (process.argv[1]?.endsWith("seed-blankets.ts")) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
