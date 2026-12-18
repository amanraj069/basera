// Tally: closes the night. Any stop still open is escalated, then the night
// outcome and the refusal hotspots by zone and reason are written. Runs when
// every stop is done, and again at 04:00 to close whatever is left.
// A medical handoff is never counted as sheltered.

import {
  PutCommand,
  QueryCommand,
  UpdateCommand,
  type DynamoDBDocumentClient,
} from "@aws-sdk/lib-dynamodb";
import type { SFNClient } from "@aws-sdk/client-sfn";
import { DescribeExecutionCommand, StopExecutionCommand } from "@aws-sdk/client-sfn";
import { nightOf } from "../../shared/geo";
import { keys } from "../../shared/keys";
import { FINAL_STATES, type StopState } from "../../shared/night";

export interface TallyDeps {
  ddb: Pick<DynamoDBDocumentClient, "send">;
  sfn: Pick<SFNClient, "send">;
  now: () => Date;
}

export interface StopRow {
  PK: string;
  SK: string;
  van: number;
  stop: number;
  people: number;
  zone: string | null;
  state: StopState;
  revisit: boolean;
  refusalReason?: string | null;
  history?: { step: string; reason?: string }[];
}

export interface Outcome {
  sheltered: number;
  refused: number;
  medical: number;
  escalated: number;
  revisits: number;
  revisitsSheltered: number;
  stops: number;
  people: number;
}

export interface Hotspot {
  zone: string;
  reason: string;
  refusals: number;
  people: number;
}

// Pure: works out the night from its stops. Counts people, not stops.
export function tallyNight(rows: StopRow[]): {
  outcome: Outcome;
  hotspots: Hotspot[];
  toEscalate: StopRow[];
} {
  const base = rows.filter((r) => !r.revisit);
  const revisitOf = new Map(
    rows.filter((r) => r.revisit).map((r) => [`${r.van}#${r.stop}`, r] as const),
  );
  const outcome: Outcome = {
    sheltered: 0,
    refused: 0,
    medical: 0,
    escalated: 0,
    revisits: 0,
    revisitsSheltered: 0,
    stops: base.length,
    people: 0,
  };
  const toEscalate: StopRow[] = [];
  const hot = new Map<string, Hotspot>();
  const addRefusal = (r: StopRow, reason: string | null | undefined) => {
    const zone = r.zone ?? "Unknown";
    const why = reason ?? "other";
    const k = `${zone}#${why}`;
    const h = hot.get(k) ?? { zone, reason: why, refusals: 0, people: 0 };
    h.refusals += 1;
    h.people += r.people;
    hot.set(k, h);
  };

  for (const s of base) {
    outcome.people += s.people;
    const again = revisitOf.get(`${s.van}#${s.stop}`);
    // A refusal before a revisit still counts as a refusal in the hotspots.
    if (again) {
      outcome.revisits += 1;
      addRefusal(s, s.refusalReason);
    }
    const last = again ?? s;
    let state = last.state;
    if (!FINAL_STATES.includes(state)) {
      toEscalate.push(last);
      state = "escalated";
    }
    if (state === "refused") addRefusal(last, last.refusalReason);
    if (state === "sheltered" && again) outcome.revisitsSheltered += 1;
    outcome[state as "sheltered" | "refused" | "medical" | "escalated"] += s.people;
  }

  const hotspots = [...hot.values()].sort(
    (a, b) => b.refusals - a.refusals || a.zone.localeCompare(b.zone),
  );
  return { outcome, hotspots, toEscalate };
}

export interface TallyInput {
  table: string;
  night?: string;
  // Set by the 04:00 close: stops the night's workflow if it still runs.
  close?: boolean;
  // The run being tallied. The 04:00 close leaves it out and tallies the
  // night's current run.
  runId?: string;
}

export async function tally(deps: TallyDeps, input: TallyInput) {
  const night = input.night ?? nightOf(deps.now());
  const { table } = input;
  const at = deps.now().toISOString();

  const run = await deps.ddb.send(
    new QueryCommand({
      TableName: table,
      KeyConditionExpression: "PK = :pk AND SK = :sk",
      ExpressionAttributeValues: { ":pk": `NIGHT#${night}`, ":sk": "META" },
    }),
  );
  const current = run.Items?.[0]?.runId as string | undefined;
  const runId = input.runId ?? current;
  // An older run that ends late closes its own stops but leaves the night's
  // outcome to the run that is current.
  const stale = Boolean(input.runId && current && input.runId !== current);

  if (input.close) {
    const arn = run.Items?.[0]?.executionArn as string | undefined;
    if (arn) {
      const ex = await deps.sfn.send(new DescribeExecutionCommand({ executionArn: arn }));
      if (ex.status === "RUNNING") {
        await deps.sfn.send(
          new StopExecutionCommand({ executionArn: arn, cause: "Night closed at 04:00" }),
        );
      }
    }
  }

  const items = await deps.ddb.send(
    new QueryCommand({
      TableName: table,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :v)",
      ExpressionAttributeValues: { ":pk": `NIGHT#${night}`, ":v": "VAN#" },
    }),
  );
  // Only this run's stops. Another run's open stops are never escalated here.
  const rows = (items.Items ?? []).filter(
    (i) => i.type === "Stop" && (!runId || i.runId === runId),
  ) as unknown as StopRow[];
  const { outcome, hotspots, toEscalate } = tallyNight(rows);

  for (const s of toEscalate) {
    await deps.ddb.send(
      new UpdateCommand({
        TableName: table,
        Key: { PK: s.PK, SK: s.SK },
        UpdateExpression:
          "SET #state = :e, escalatedBecause = :why, history = list_append(if_not_exists(history, :empty), :h) REMOVE awaitKey, awaitKind, awaitDeadline",
        ExpressionAttributeNames: { "#state": "state" },
        ExpressionAttributeValues: {
          ":e": "escalated",
          ":why": "still open when the night closed",
          ":h": [{ at, step: "escalated" }],
          ":empty": [],
        },
      }),
    );
  }

  if (stale) return { night, outcome, hotspots, escalatedAtClose: toEscalate.length, stale };

  const tag = rows.some((r) => (r as unknown as { tag?: string }).tag === "SIMULATED")
    ? "SIMULATED"
    : "LIVE";
  for (const h of hotspots) {
    await deps.ddb.send(
      new PutCommand({
        TableName: table,
        Item: { ...keys.hotspot(night, h.zone, h.reason), type: "Hotspot", night, ...h, tag },
      }),
    );
  }
  await deps.ddb.send(
    new UpdateCommand({
      TableName: table,
      Key: keys.nightRun(night),
      UpdateExpression:
        "SET outcome = :o, outcomeTag = :tag, planState = :closed, talliedAt = :at REMOVE awaitKey, awaitKind, awaitDeadline",
      ExpressionAttributeValues: { ":o": outcome, ":tag": tag, ":closed": "closed", ":at": at },
    }),
  );
  return { night, outcome, hotspots, escalatedAtClose: toEscalate.length, stale };
}
