// Decision API, signed in roles only.
//   POST /decisions  { key, outcome, reason? }
// Spends a waiting task token exactly once. The token moves PENDING to USED
// with a conditional write. A repeat answer gets 409 and a late one 410.
// Only the right person may answer each wait:
//   approval  officer
//   accept    the crew on that van
//   atstop    the crew on that van
//   confirm   the crew on that van, at the shelter: dropped there, or the
//             shelter is full and the van goes on to the next one

import { SendTaskSuccessCommand, type SFNClient } from "@aws-sdk/client-sfn";
import {
  GetCommand,
  QueryCommand,
  UpdateCommand,
  type DynamoDBDocumentClient,
} from "@aws-sdk/lib-dynamodb";
import { z } from "zod";
import { keys, type Key } from "../../shared/keys";
import { REFUSAL_REASONS, type AwaitKind } from "../../shared/night";
import { groupsOf } from "../pin/handler";
import { stopKey } from "../workflow/steps";

export interface Deps {
  ddb: Pick<DynamoDBDocumentClient, "send">;
  sfn: Pick<SFNClient, "send">;
  table: string;
  now: () => Date;
}

export interface DecideEvent {
  rawPath: string;
  body?: string | null;
  requestContext: {
    http: { method: string };
    authorizer?: { jwt?: { claims?: Record<string, unknown> } };
  };
}

const json = (statusCode: number, body: unknown) => ({
  statusCode,
  headers: { "content-type": "application/json", "cache-control": "no-store" },
  body: JSON.stringify(body),
});

const OUTCOMES: Record<AwaitKind, string[]> = {
  approval: ["approved"],
  accept: ["accepted"],
  atstop: ["picked_up", "refused", "medical"],
  // The workflow reads bed_given as dropped at the shelter. Anything else
  // reroutes the van to the next shelter, then escalates.
  confirm: ["bed_given", "not_arrived"],
};

export const decisionInput = z
  .object({
    key: z.string().min(1).max(200),
    outcome: z.string(),
    reason: z.enum(REFUSAL_REASONS).optional(),
  })
  .refine((d) => (d.outcome === "refused") === (d.reason !== undefined), {
    message: "a refusal needs one reason, and only a refusal has one",
  });

interface Token {
  key: string;
  token: string;
  status: "PENDING" | "USED" | "LATE";
  kind: AwaitKind;
  night: string;
  runId: string;
  van: number | null;
  stop: number | null;
  revisit: boolean;
  deadline: string;
}

async function get(deps: Deps, key: Key) {
  return (await deps.ddb.send(new GetCommand({ TableName: deps.table, Key: key }))).Item;
}

// Who may answer this wait.
async function allowed(deps: Deps, t: Token, username: string, groups: string[]) {
  if (t.kind === "approval") return groups.includes("officer");
  // Every other wait belongs to the crew on that van.
  if (!groups.includes("crew")) return false;
  const owner =
    t.kind === "accept"
      ? await get(deps, keys.van(t.night, t.van!))
      : await get(deps, stopKey(t.night, t.van!, t.stop!, t.revisit));
  return owner?.crew === username;
}

async function note(deps: Deps, key: Key, state: string | null, step: string, extra = {}) {
  const at = deps.now().toISOString();
  const entries = Object.entries(extra);
  await deps.ddb.send(
    new UpdateCommand({
      TableName: deps.table,
      Key: key,
      UpdateExpression: `SET ${state ? "#state = :state, " : ""}history = list_append(if_not_exists(history, :empty), :h), updatedAt = :at${entries
        .map(([k]) => `, #${k} = :${k}`)
        .join("")} REMOVE awaitKey, awaitKind, awaitDeadline`,
      ExpressionAttributeNames: {
        ...(state ? { "#state": "state" } : {}),
        ...Object.fromEntries(entries.map(([k]) => [`#${k}`, k])),
      },
      ExpressionAttributeValues: {
        ...(state ? { ":state": state } : {}),
        ":h": [{ at, step, ...extra }],
        ":empty": [],
        ":at": at,
        ...Object.fromEntries(entries.map(([k, v]) => [`:${k}`, v])),
      },
    }),
  );
}

// Writes what the decision means for the night before the workflow moves on.
async function apply(deps: Deps, t: Token, outcome: string, reason?: string) {
  if (t.kind === "approval") {
    await deps.ddb.send(
      new UpdateCommand({
        TableName: deps.table,
        Key: keys.nightRun(t.night),
        UpdateExpression:
          "SET planState = :s, approvedAt = :at REMOVE awaitKey, awaitKind, awaitDeadline",
        ExpressionAttributeValues: { ":s": "approved", ":at": deps.now().toISOString() },
      }),
    );
    const stops = await deps.ddb.send(
      new QueryCommand({
        TableName: deps.table,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :v)",
        ExpressionAttributeValues: { ":pk": `NIGHT#${t.night}`, ":v": "VAN#" },
      }),
    );
    for (const s of stops.Items ?? []) {
      if (s.type === "Stop" && s.runId === t.runId && s.state === "planned") {
        await note(deps, { PK: s.PK, SK: s.SK }, "approved", "approved");
      }
    }
    return;
  }
  if (t.kind === "accept") {
    await note(deps, keys.van(t.night, t.van!), "accepted", "accepted");
    const stops = await deps.ddb.send(
      new QueryCommand({
        TableName: deps.table,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :v)",
        ExpressionAttributeValues: { ":pk": `NIGHT#${t.night}`, ":v": `VAN#${t.van}#STOP#` },
      }),
    );
    for (const s of stops.Items ?? []) {
      if (s.runId === t.runId && s.state === "approved") {
        await note(deps, { PK: s.PK, SK: s.SK }, "accepted", "accepted");
      }
    }
    return;
  }

  const key = stopKey(t.night, t.van!, t.stop!, t.revisit);
  if (t.kind === "atstop") {
    if (outcome === "refused") {
      await note(deps, key, "refused", "refused", { refusalReason: reason });
    } else {
      await note(deps, key, outcome, outcome === "medical" ? "medical handoff" : "picked up");
    }
    return;
  }

  // confirm: the crew at the shelter.
  if (outcome === "not_arrived") {
    await note(deps, key, null, "shelter full");
    return;
  }
  const stop = await get(deps, key);
  const code = (stop?.shelter as { code: string }).code;
  // The shelter already said how many beds it has free tonight, so the crew
  // dropping the person there is what counts them as sheltered.
  await note(deps, key, "sheltered", "dropped at shelter");
  // One bed less for each person at the stop, never below zero. The plan
  // held this many beds and the tally counts this many people as sheltered.
  const people = Math.max(1, Number(stop?.people) || 1);
  const beds = keys.freeBeds(code, t.night);
  try {
    await deps.ddb.send(
      new UpdateCommand({
        TableName: deps.table,
        Key: beds,
        UpdateExpression: "SET freeBeds = freeBeds - :n",
        ConditionExpression: "freeBeds >= :n",
        ExpressionAttributeValues: { ":n": people },
      }),
    );
  } catch (err) {
    if ((err as { name?: string }).name !== "ConditionalCheckFailedException") throw err;
    // Fewer beds on record than people given one: the shelter is full.
    try {
      await deps.ddb.send(
        new UpdateCommand({
          TableName: deps.table,
          Key: beds,
          UpdateExpression: "SET freeBeds = :zero",
          ConditionExpression: "freeBeds < :n",
          ExpressionAttributeValues: { ":zero": 0, ":n": people },
        }),
      );
    } catch (again) {
      if ((again as { name?: string }).name !== "ConditionalCheckFailedException") throw again;
    }
  }
}

export async function route(deps: Deps, event: DecideEvent) {
  if (event.requestContext.http.method !== "POST" || !/^\/decisions\/?$/.test(event.rawPath)) {
    return json(404, { error: "not found" });
  }
  const claims = event.requestContext.authorizer?.jwt?.claims;
  const username = (claims?.username ?? claims?.["cognito:username"]) as string | undefined;
  if (!claims || !username) return json(401, { error: "sign in" });

  let parsed;
  try {
    parsed = decisionInput.safeParse(JSON.parse(event.body ?? ""));
  } catch {
    return json(400, { error: "invalid" });
  }
  if (!parsed.success) return json(400, { error: "invalid" });
  const { key, outcome, reason } = parsed.data;

  const t = (await get(deps, keys.token(key))) as Token | undefined;
  if (!t) return json(404, { error: "no such wait" });
  if (!(await allowed(deps, t, username, groupsOf(claims)))) {
    return json(403, { error: "not yours to answer" });
  }
  if (!OUTCOMES[t.kind].includes(outcome)) return json(400, { error: "invalid" });

  const now = deps.now().toISOString();
  if (t.status === "USED") return json(409, { error: "already answered" });
  if (t.status === "LATE" || t.deadline <= now) return json(410, { error: "too late" });

  // Spend the token once.
  try {
    await deps.ddb.send(
      new UpdateCommand({
        TableName: deps.table,
        Key: keys.token(key),
        UpdateExpression: "SET #status = :used, usedBy = :by, usedAt = :now, outcome = :o",
        ConditionExpression: "#status = :pending AND deadline > :now",
        ExpressionAttributeNames: { "#status": "status" },
        ExpressionAttributeValues: {
          ":used": "USED",
          ":pending": "PENDING",
          ":by": username,
          ":now": now,
          ":o": outcome,
        },
      }),
    );
  } catch (err) {
    if ((err as { name?: string }).name !== "ConditionalCheckFailedException") throw err;
    const again = (await get(deps, keys.token(key))) as Token | undefined;
    return again?.status === "USED"
      ? json(409, { error: "already answered" })
      : json(410, { error: "too late" });
  }

  await apply(deps, t, outcome, reason);
  try {
    await deps.sfn.send(
      new SendTaskSuccessCommand({
        taskToken: t.token,
        output: JSON.stringify({ outcome, reason: reason ?? null, by: username, at: now }),
      }),
    );
  } catch (err) {
    const name = (err as { name?: string }).name;
    if (name === "TaskTimedOut" || name === "InvalidToken" || name === "TaskDoesNotExist") {
      await deps.ddb.send(
        new UpdateCommand({
          TableName: deps.table,
          Key: keys.token(key),
          UpdateExpression: "SET #status = :late",
          ExpressionAttributeNames: { "#status": "status" },
          ExpressionAttributeValues: { ":late": "LATE" },
        }),
      );
      return json(410, { error: "too late" });
    }
    throw err;
  }
  return json(200, { key, outcome, reason: reason ?? null });
}
