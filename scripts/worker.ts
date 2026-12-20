// Laptop worker for the night workflow while Lambda cannot be deployed.
// Polls the two Step Functions activities:
//   basera-work   runs BuildPlan, the record steps, reassign and Tally, then answers
//   basera-await  stores the task token so the decision API can answer later
// The same functions become Lambda handlers once Lambda is available.
//
// Usage: pnpm worker

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { GeoRoutesClient } from "@aws-sdk/client-geo-routes";
import {
  GetActivityTaskCommand,
  SendTaskFailureCommand,
  SendTaskSuccessCommand,
  SFNClient,
} from "@aws-sdk/client-sfn";
import { PollyClient } from "@aws-sdk/client-polly";
import { S3Client } from "@aws-sdk/client-s3";
import {
  bedrockWriter,
  chatWriter,
  firstToAnswer,
  writeBriefing,
  type BriefingInput,
} from "../functions/briefing/handler";
import { buildPlan, type PlanInput } from "../functions/plan/handler";
import { saveReplay } from "../functions/replay/handler";
import { tally, type TallyInput } from "../functions/tally/handler";
import {
  reassign,
  record,
  storeToken,
  type AwaitInput,
  type RecordInput,
} from "../functions/workflow/steps";

const REGION = "ap-south-1";
const sfn = new SFNClient({ region: REGION });
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }), {
  marshallOptions: { removeUndefinedValues: true },
});
const routes = new GeoRoutesClient({ region: REGION });
const now = () => new Date();
const briefingDeps = () => {
  const bucket = process.env.RAW_BUCKET;
  if (!bucket) throw new Error("Set RAW_BUCKET, see pnpm env:write");
  const id = process.env.GUARDRAIL_ID;
  const version = process.env.GUARDRAIL_VERSION;
  // Bedrock first. The second writer is only set while Bedrock is on hold.
  const { WRITER_URL: url, WRITER_KEY: key, WRITER_MODEL: model } = process.env;
  const writers = [bedrockWriter(id && version ? { id, version } : undefined)];
  if (url && key && model) writers.push(chatWriter({ url, key, model }));
  return {
    ddb,
    s3: new S3Client({ region: REGION }),
    polly: new PollyClient({ region: REGION }),
    bucket,
    write: firstToAnswer(writers),
    now,
  };
};

// Only these tables may be named in a workflow input.
const TABLES = [process.env.TABLE_NAME, process.env.TEST_TABLE_NAME].filter(Boolean);

function checkTable(table: unknown): string {
  if (typeof table !== "string" || !TABLES.includes(table)) {
    throw new Error(`table ${String(table)} is not allowed`);
  }
  return table;
}

type WorkInput = { op: string; [k: string]: unknown };

export async function runWork(input: WorkInput): Promise<unknown> {
  switch (input.op) {
    case "buildPlan": {
      const raw = input.input as Record<string, unknown>;
      const plan: PlanInput = {
        table: checkTable(raw.table),
        demo: raw.demo === true,
        severity: raw.severity as PlanInput["severity"],
        night: raw.night as string | undefined,
        vans: typeof raw.vans === "number" ? raw.vans : undefined,
        runId: input.runId as string,
        executionArn: input.executionArn as string,
      };
      return buildPlan({ ddb, routes, now }, plan);
    }
    case "record":
      checkTable(input.table);
      return record({ ddb, now }, input as unknown as RecordInput);
    case "reassign":
      checkTable(input.table);
      return reassign({ ddb, now }, input as unknown as Parameters<typeof reassign>[1]);
    case "briefing": {
      checkTable(input.table);
      const b = await writeBriefing(briefingDeps(), input as unknown as BriefingInput);
      // Kept short in the workflow history. The full text is on the VAN item.
      return { source: b.source, planted: b.planted, problems: b.problems };
    }
    case "tally": {
      const table = checkTable(input.table);
      const result = await tally({ ddb, sfn, now }, input as unknown as TallyInput);
      // Keep the closed night replayable. A failed save never fails the tally.
      if (result.stale) return result;
      try {
        const saved = await saveReplay(
          { ddb, s3: new S3Client({ region: REGION }), table, bucket: process.env.RAW_BUCKET! },
          result.night,
        );
        log("replay saved", { key: saved?.key });
      } catch (err) {
        log("replay not saved", { error: (err as Error).message });
      }
      return result;
    }
    default:
      throw new Error(`unknown op ${input.op}`);
  }
}

function log(msg: string, extra: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ at: new Date().toISOString(), msg, ...extra }));
}

async function poll(activityArn: string, name: "work" | "await") {
  for (;;) {
    try {
      const task = await sfn.send(
        new GetActivityTaskCommand({ activityArn, workerName: `laptop-${name}` }),
      );
      if (!task.taskToken) continue;
      const input = JSON.parse(task.input ?? "{}");

      if (name === "await") {
        checkTable(input.table);
        const { key, deadline } = await storeToken(
          { ddb, now },
          input as AwaitInput,
          task.taskToken,
        );
        log("waiting", { key, deadline });
        continue;
      }

      try {
        const output = await runWork(input);
        await sfn.send(
          new SendTaskSuccessCommand({ taskToken: task.taskToken, output: JSON.stringify(output) }),
        );
        log("done", { op: input.op, event: input.event, van: input.van, stop: input.stop });
      } catch (err) {
        log("failed", { op: input.op, error: (err as Error).message });
        await sfn.send(
          new SendTaskFailureCommand({
            taskToken: task.taskToken,
            error: "WorkFailed",
            cause: (err as Error).message.slice(0, 250),
          }),
        );
      }
    } catch (err) {
      log("poll error", { activity: name, error: (err as Error).message });
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

export function startWorker() {
  const work = process.env.WORK_ACTIVITY_ARN;
  const wait = process.env.AWAIT_ACTIVITY_ARN;
  if (!work || !wait)
    throw new Error("Set WORK_ACTIVITY_ARN and AWAIT_ACTIVITY_ARN, see pnpm env:write");
  log("worker started", { tables: TABLES });
  // A few pollers each, because vans run side by side.
  for (let i = 0; i < 2; i++) void poll(work, "work");
  for (let i = 0; i < 3; i++) void poll(wait, "await");
}

if (process.argv[1]?.endsWith("worker.ts")) startWorker();
