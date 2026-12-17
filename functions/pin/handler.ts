// Pin API, signed in crew only.
//   GET /stops/{van}/{stop}/pin   exact pins and landmark notes for one stop
// Only the crew member assigned to that stop tonight gets an answer. Anyone
// else gets 403, including officers and other crews.

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { BatchGetCommand, DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";
import { nightOf } from "../../shared/geo";
import { keys } from "../../shared/keys";

const REGION = "ap-south-1";

export interface Deps {
  ddb: Pick<DynamoDBDocumentClient, "send">;
  table: string;
  now: () => Date;
}

// The shape API Gateway passes once the JWT authorizer has checked the token.
export interface PinEvent {
  rawPath: string;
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

export function groupsOf(claims: Record<string, unknown>): string[] {
  const raw = claims["cognito:groups"];
  if (Array.isArray(raw)) return raw.map(String);
  // API Gateway flattens arrays to "[a b]".
  if (typeof raw === "string")
    return raw
      .replace(/^\[|\]$/g, "")
      .split(/[\s,]+/)
      .filter(Boolean);
  return [];
}

export async function route(deps: Deps, event: PinEvent) {
  const match = event.rawPath.match(/^\/stops\/(\d{1,2})\/(\d{1,2})\/pin\/?$/);
  if (event.requestContext.http.method !== "GET" || !match)
    return json(404, { error: "not found" });

  const claims = event.requestContext.authorizer?.jwt?.claims;
  const username = (claims?.username ?? claims?.["cognito:username"]) as string | undefined;
  if (!claims || !username) return json(401, { error: "sign in" });
  if (!groupsOf(claims).includes("crew")) return json(403, { error: "crew only" });

  const night = nightOf(deps.now());
  const stop = await deps.ddb.send(
    new GetCommand({
      TableName: deps.table,
      Key: keys.stop(night, Number(match[1]), Number(match[2])),
    }),
  );
  // Same answer for a missing stop and someone else's stop, so nothing leaks.
  if (!stop.Item || stop.Item.crew !== username) return json(403, { error: "not your stop" });

  const ids = (stop.Item.reportIds ?? []) as string[];
  if (ids.length === 0) return json(200, { night, pins: [] });
  const got = await deps.ddb.send(
    new BatchGetCommand({
      RequestItems: {
        [deps.table]: {
          Keys: ids.map((id) => keys.report(night, id)),
          ProjectionExpression: "id, exactLat, exactLng, note, people, tag",
        },
      },
    }),
  );
  const pins = (got.Responses?.[deps.table] ?? []).map((r) => ({
    id: r.id as string,
    lat: r.exactLat as number,
    lng: r.exactLng as number,
    note: (r.note as string | null) ?? null,
    people: r.people as number,
    // Demo reports stay SIMULATED all the way to the crew.
    tag: (r.tag as string | undefined) ?? "LIVE",
  }));
  return json(200, { night, pins });
}

export function defaultDeps(table = process.env.TABLE_NAME): Deps {
  if (!table) throw new Error("Set TABLE_NAME");
  return {
    ddb: DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION })),
    table,
    now: () => new Date(),
  };
}

export const handler = async (event: PinEvent) => route(defaultDeps(), event);
