// Steps the night workflow runs that are not a person's decision: storing a
// task token while it waits for someone, and recording what happens when a
// wait runs out, a stop is refused on a severe night, or a shelter does not
// confirm. A Lambda or the laptop worker calls these.

import {
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
  type DynamoDBDocumentClient,
} from "@aws-sdk/lib-dynamodb";
import { keys, type Key } from "../../shared/keys";
import { awaitKey, MAX_SHELTER_TRIES, VANS, type AwaitKind } from "../../shared/night";

export interface StepDeps {
  ddb: Pick<DynamoDBDocumentClient, "send">;
  now: () => Date;
}

interface Base {
  table: string;
  night: string;
  runId: string;
}

export interface AwaitInput extends Base {
  kind: AwaitKind;
  timeout: number;
  // When the workflow entered the wait. Its own timer starts here.
  enteredAt?: string;
  van?: number;
  stop?: number;
  revisit?: boolean;
  attempt?: number;
  tries?: number;
}

export const stopKey = (night: string, van: number, stop: number, revisit: boolean): Key =>
  revisit ? keys.revisit(night, van, stop) : keys.stop(night, van, stop);

// How long before the workflow's timeout the decision API stops taking answers.
export const DEADLINE_MARGIN_MS = 2000;

export function keyFor(input: AwaitInput): string {
  const { night, runId, van = 0, stop = 0, revisit = false } = input;
  switch (input.kind) {
    case "approval":
      return awaitKey.approval(night, runId, input.attempt ?? 1);
    case "accept":
      return awaitKey.accept(night, runId, van, input.attempt ?? 1);
    case "atstop":
      return awaitKey.atStop(night, runId, van, stop, revisit);
    case "confirm":
      return awaitKey.confirm(night, runId, van, stop, revisit, input.tries ?? 1);
  }
}

// Keeps the task token so the decision API can spend it once, and points the
// waiting item at it so the screens know what they are answering.
export async function storeToken(deps: StepDeps, input: AwaitInput, token: string) {
  const key = keyFor(input);
  const now = deps.now();
  // The workflow times the wait from when it entered the state, not from
  // when this token is stored. The stored deadline ends a little before
  // the workflow's own, so an answer accepted here always reaches it.
  const entered = input.enteredAt ? new Date(input.enteredAt).getTime() : now.getTime();
  const deadline = new Date(entered + input.timeout * 1000 - DEADLINE_MARGIN_MS).toISOString();
  await deps.ddb.send(
    new PutCommand({
      TableName: input.table,
      Item: {
        ...keys.token(key),
        type: "Token",
        key,
        token,
        status: "PENDING",
        kind: input.kind,
        night: input.night,
        runId: input.runId,
        van: input.van ?? null,
        stop: input.stop ?? null,
        revisit: input.revisit ?? false,
        createdAt: now.toISOString(),
        deadline,
        ttl: Math.floor(now.getTime() / 1000) + 48 * 3600,
      },
    }),
  );

  const target =
    input.kind === "approval"
      ? keys.nightRun(input.night)
      : input.kind === "accept"
        ? keys.van(input.night, input.van!)
        : stopKey(input.night, input.van!, input.stop!, input.revisit ?? false);
  await deps.ddb.send(
    new UpdateCommand({
      TableName: input.table,
      Key: target,
      UpdateExpression: "SET awaitKey = :k, awaitKind = :kind, awaitDeadline = :d",
      ExpressionAttributeValues: { ":k": key, ":kind": input.kind, ":d": deadline },
    }),
  );
  return { key, deadline };
}

const historyEntry = (at: string, step: string, extra: Record<string, unknown> = {}) => ({
  at,
  step,
  ...extra,
});

async function appendState(
  deps: StepDeps,
  table: string,
  key: Key,
  state: string,
  step: string,
  extra: Record<string, unknown> = {},
) {
  const at = deps.now().toISOString();
  const sets = Object.keys(extra).map((k) => `#${k} = :${k}`);
  await deps.ddb.send(
    new UpdateCommand({
      TableName: table,
      Key: key,
      UpdateExpression: `SET #state = :state, history = list_append(if_not_exists(history, :empty), :h), updatedAt = :at${sets.map((s) => `, ${s}`).join("")} REMOVE awaitKey, awaitKind, awaitDeadline`,
      ExpressionAttributeNames: {
        "#state": "state",
        ...Object.fromEntries(Object.keys(extra).map((k) => [`#${k}`, k])),
      },
      ExpressionAttributeValues: {
        ":state": state,
        ":h": [historyEntry(at, step, extra)],
        ":empty": [],
        ":at": at,
        ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [`:${k}`, v])),
      },
    }),
  );
}

export interface RecordInput extends Base {
  event: "stop_timeout" | "queue_revisit" | "confirm_failed" | "van_unaccepted";
  van: number;
  stop?: number;
  revisit?: boolean;
  tries?: number;
}

// Records a step the workflow took on its own.
export async function record(deps: StepDeps, input: RecordInput) {
  const { table, night, van } = input;
  const revisit = input.revisit ?? false;

  if (input.event === "stop_timeout") {
    await appendState(
      deps,
      table,
      stopKey(night, van, input.stop!, revisit),
      "escalated",
      "escalated",
      {
        escalatedBecause: "crew did not answer in time",
      },
    );
    return { escalated: true };
  }

  if (input.event === "queue_revisit") {
    const base = await deps.ddb.send(
      new GetCommand({ TableName: table, Key: keys.stop(night, van, input.stop!) }),
    );
    // Copy of the stop without the wait it was answering.
    const item = { ...base.Item! };
    delete item.awaitKey;
    delete item.awaitKind;
    delete item.awaitDeadline;
    const at = deps.now().toISOString();
    await deps.ddb.send(
      new PutCommand({
        TableName: table,
        Item: {
          ...item,
          ...keys.revisit(night, van, input.stop!),
          revisit: true,
          state: "accepted",
          tries: 1,
          refusalReason: null,
          revisitOf: item.SK,
          history: [historyEntry(at, "revisit queued")],
        },
        ConditionExpression: "attribute_not_exists(PK)",
      }),
    );
    await appendState(
      deps,
      table,
      keys.stop(night, van, input.stop!),
      "revisit_queued",
      "revisit queued",
    );
    return { queued: true };
  }

  if (input.event === "confirm_failed") {
    const key = stopKey(night, van, input.stop!, revisit);
    const got = await deps.ddb.send(new GetCommand({ TableName: table, Key: key }));
    const item = got.Item!;
    const tries = (input.tries ?? (item.tries as number)) + 1;
    const alternatives = (item.alternatives ?? []) as { code: string }[];
    const next = alternatives[tries - 2];
    if (tries > MAX_SHELTER_TRIES || !next) {
      await appendState(deps, table, key, "escalated", "escalated", {
        escalatedBecause: "not dropped at a shelter in time",
      });
      return { escalated: true, tries };
    }
    await appendState(deps, table, key, "picked_up", "rerouted", { shelter: next, tries });
    return { escalated: false, tries };
  }

  // van_unaccepted: nobody took the run, so every stop on it escalates.
  const stops = await deps.ddb.send(
    new QueryCommand({
      TableName: table,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :v)",
      ExpressionAttributeValues: { ":pk": `NIGHT#${night}`, ":v": `VAN#${van}#STOP#` },
    }),
  );
  for (const s of stops.Items ?? []) {
    if (s.runId !== input.runId) continue;
    await appendState(
      deps,
      table,
      { PK: s.PK as string, SK: s.SK as string },
      "escalated",
      "escalated",
      {
        escalatedBecause: "no crew accepted the run",
      },
    );
  }
  return { escalated: true };
}

// Hands an unaccepted van to the backup crew.
export async function reassign(deps: StepDeps, input: Base & { van: number }) {
  const got = await deps.ddb.send(
    new GetCommand({ TableName: input.table, Key: keys.van(input.night, input.van) }),
  );
  const current = got.Item?.crew as string;
  const others = VANS.map((v) => v.crew).filter((c) => c !== current);
  const crew = others[0] ?? current;
  await deps.ddb.send(
    new UpdateCommand({
      TableName: input.table,
      Key: keys.van(input.night, input.van),
      UpdateExpression:
        "SET crew = :c, reassignedFrom = :from REMOVE awaitKey, awaitKind, awaitDeadline",
      ExpressionAttributeValues: { ":c": crew, ":from": current },
    }),
  );
  const stops = await deps.ddb.send(
    new QueryCommand({
      TableName: input.table,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :v)",
      ExpressionAttributeValues: { ":pk": `NIGHT#${input.night}`, ":v": `VAN#${input.van}#STOP#` },
    }),
  );
  for (const s of stops.Items ?? []) {
    if (s.runId !== input.runId) continue;
    await deps.ddb.send(
      new UpdateCommand({
        TableName: input.table,
        Key: { PK: s.PK, SK: s.SK },
        UpdateExpression: "SET crew = :c",
        ExpressionAttributeValues: { ":c": crew },
      }),
    );
  }
  return { crew };
}
