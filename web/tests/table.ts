// Direct access to the test table for setting up a night. Refuses any other table.
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DescribeExecutionCommand, SFNClient, StopExecutionCommand } from "@aws-sdk/client-sfn";
import {
  DeleteCommand,
  GetCommand,
  DynamoDBDocumentClient,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";

const table = process.env.TEST_TABLE_NAME ?? "";
if (!table.endsWith("-test")) throw new Error("tests only touch the test table");
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: "ap-south-1" }));
const sfn = new SFNClient({ region: "ap-south-1" });

export function nightNow(): string {
  const ist = new Date(Date.now() + 330 * 60_000);
  if (ist.getUTCHours() < 6) ist.setUTCDate(ist.getUTCDate() - 1);
  return ist.toISOString().slice(0, 10);
}

// Clears tonight's run, stops and reports, and puts the caretaker's shelter
// back on the estimate, so each test starts before 22:00.
export async function resetNight(shelter: string) {
  const night = nightNow();
  // A run left waiting by an earlier failed test must not close this one.
  const meta = await ddb.send(
    new GetCommand({ TableName: table, Key: { PK: `NIGHT#${night}`, SK: "META" } }),
  );
  const arn = meta.Item?.executionArn as string | undefined;
  if (arn) {
    const ex = await sfn.send(new DescribeExecutionCommand({ executionArn: arn }));
    if (ex.status === "RUNNING") {
      await sfn.send(new StopExecutionCommand({ executionArn: arn, cause: "test reset" }));
    }
  }
  const items = await ddb.send(
    new QueryCommand({
      TableName: table,
      KeyConditionExpression: "PK = :pk",
      ExpressionAttributeValues: { ":pk": `NIGHT#${night}` },
    }),
  );
  for (const i of items.Items ?? []) {
    if (i.SK === "META") continue;
    await ddb.send(new DeleteCommand({ TableName: table, Key: { PK: i.PK, SK: i.SK } }));
  }
  await ddb.send(
    new UpdateCommand({
      TableName: table,
      Key: { PK: `NIGHT#${night}`, SK: "META" },
      UpdateExpression:
        "REMOVE planState, runId, executionArn, outcome, outcomeTag, awaitKey, awaitKind, awaitDeadline, plantWrongCount",
    }),
  );
  await ddb.send(
    new UpdateCommand({
      TableName: table,
      Key: { PK: `SHELTER#${shelter}`, SK: `BEDS#${night}` },
      UpdateExpression: "SET tag = :e, freeBeds = :n REMOVE setAt",
      ExpressionAttributeValues: { ":e": "ESTIMATE", ":n": 37 },
    }),
  );
}

export async function fileReport(
  id: string,
  lat: number,
  lng: number,
  people: number,
  note: string,
) {
  const night = nightNow();
  const now = Date.now();
  await ddb.send(
    new PutCommand({
      TableName: table,
      Item: {
        PK: `NIGHT#${night}`,
        SK: `REPORT#${id}`,
        type: "Report",
        id,
        night,
        exactLat: lat,
        exactLng: lng,
        note,
        lat: Math.round(lat * 100) / 100,
        lng: Math.round(lng * 100) / 100,
        people,
        status: "new",
        tag: "SIMULATED",
        createdAt: new Date(now).toISOString(),
        ttl: Math.floor(now / 1000) + 48 * 3600,
      },
    }),
  );
}

// Blanket Run starts fresh: the seeded stock is back at its points, tonight
// has no asks, and no volunteer holds a bundle.
export async function resetBlankets() {
  const { seedItems } = await import("../../scripts/seed-blankets");
  const night = nightNow();
  for (const pk of ["BLANKETS", `BLANKETS#${night}`]) {
    const old = await ddb.send(
      new QueryCommand({
        TableName: table,
        KeyConditionExpression: "PK = :pk",
        ExpressionAttributeValues: { ":pk": pk },
      }),
    );
    for (const i of old.Items ?? []) {
      await ddb.send(new DeleteCommand({ TableName: table, Key: { PK: i.PK, SK: i.SK } }));
    }
  }
  for (const user of ["volunteer1", "volunteer2"]) {
    await ddb.send(
      new DeleteCommand({ TableName: table, Key: { PK: `VOLUNTEER#${user}`, SK: "RUN" } }),
    );
  }
  for (const item of seedItems()) await ddb.send(new PutCommand({ TableName: table, Item: item }));
}

// A second shelter asks for blankets, written the way the caretaker's save does.
export async function askFor(code: string, asked: number): Promise<string> {
  const s = (
    await ddb.send(new GetCommand({ TableName: table, Key: { PK: `SHELTER#${code}`, SK: "META" } }))
  ).Item as { name: string; lat: number; lng: number };
  await ddb.send(
    new PutCommand({
      TableName: table,
      Item: {
        PK: `BLANKETS#${nightNow()}`,
        SK: `NEED#${code}#blanket`,
        type: "BlanketNeed",
        code,
        name: s.name,
        lat: s.lat,
        lng: s.lng,
        item: "blanket",
        asked,
        received: 0,
        incoming: 0,
        room: asked,
        tag: "LIVE",
      },
    }),
  );
  return s.name;
}
