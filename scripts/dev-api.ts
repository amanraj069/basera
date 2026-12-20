// Local stand in for API Gateway while Lambda cannot be deployed. Runs the
// same handlers with the same event shapes, and checks Cognito tokens the
// way the JWT authorizer will.
//
// Usage: pnpm dev:api            uses TABLE_NAME
//        pnpm dev:api --test     uses TEST_TABLE_NAME

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { CognitoJwtVerifier } from "aws-jwt-verify";
import * as publicApi from "../functions/public/handler";
import { DeleteObjectCommand, GetObjectCommand, type S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import * as pinApi from "../functions/pin/handler";
import * as photoApi from "../functions/photo/handler";
import * as audioApi from "../functions/audio/handler";
import * as decideApi from "../functions/decide/handler";
import * as demoApi from "../functions/demo/handler";
import * as nightApi from "../functions/night/handler";
import * as replayApi from "../functions/replay/handler";
import * as blanketsApi from "../functions/blankets/handler";
import { SFNClient } from "@aws-sdk/client-sfn";

const useTest = process.argv.includes("--test");
const table = useTest ? process.env.TEST_TABLE_NAME : process.env.TABLE_NAME;
// A host sets PORT. WEB_ORIGIN may list more than one site, split by commas.
const port = Number(process.env.PORT ?? process.env.API_PORT ?? 4000);
const allowedOrigins = (process.env.WEB_ORIGIN ?? "http://localhost:3000")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);
if (!table) throw new Error("Set TABLE_NAME and TEST_TABLE_NAME, see pnpm env:write");

const audioBase = audioApi.defaultDeps();
// A report's photo has its faces covered here before it is saved.
const publicDeps = {
  ...publicApi.defaultDeps(table),
  photos: photoApi.defaultDeps(audioBase.s3 as S3Client, audioBase.bucket),
};
const pinDeps = {
  ...pinApi.defaultDeps(table),
  // The photo link works for 15 minutes and only the assigned crew gets one.
  sign: (key: string) =>
    getSignedUrl(
      audioBase.s3 as S3Client,
      new GetObjectCommand({ Bucket: audioBase.bucket, Key: key }),
      { expiresIn: 900 },
    ),
};
const audioDeps = { ...audioBase, data: publicDeps };
const decideDeps = {
  ddb: pinDeps.ddb,
  sfn: new SFNClient({ region: "ap-south-1" }),
  table,
  now: () => new Date(),
};
const demoDeps = demoApi.defaultDeps();
const nightDeps = {
  ...decideDeps,
  stateMachineArn: process.env.STATE_MACHINE_ARN!,
  // Short lived links to the crew briefing audio in the raw bucket.
  sign: (key: string) => audioDeps.sign(audioDeps.bucket, key),
  // The officer's link to a report photo, 15 minutes like the crew's.
  signPhoto: pinDeps.sign,
  // Removes a report photo when the officer deletes the report.
  deletePhoto: async (key: string) => {
    await (audioDeps.s3 as S3Client).send(
      new DeleteObjectCommand({ Bucket: audioDeps.bucket, Key: key }),
    );
  },
};
const blanketDeps = blanketsApi.defaultDeps(table);
const replayDeps = { ddb: pinDeps.ddb, s3: audioDeps.s3, table, bucket: audioDeps.bucket };
const SIGNED_IN = /^\/(stops\/|decisions$|night($|\/)|crew\/|shelter\/|blankets\/)/;
const verifier = CognitoJwtVerifier.create({
  userPoolId: process.env.USER_POOL_ID!,
  // The web client signs in real users, the demo client signs in "Try a role".
  clientId: [process.env.WEB_CLIENT_ID!, process.env.DEMO_CLIENT_ID!],
  tokenUse: "access",
});

function forwardedFor(req: IncomingMessage): string | undefined {
  const header = req.headers["x-forwarded-for"];
  const first = (Array.isArray(header) ? header[0] : header)?.split(",")[0]?.trim();
  return first || undefined;
}

// The largest body the server reads: a report with its photo.
const MAX_BODY = 1_200_000;
class TooLarge extends Error {}

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY) throw new TooLarge();
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function send(
  res: ServerResponse,
  result: { statusCode: number; headers?: Record<string, string>; body: string },
) {
  // Answer with the caller's own site when it is on the list.
  const asked = res.req.headers.origin;
  const origin = asked && allowedOrigins.includes(asked) ? asked : allowedOrigins[0]!;
  res.writeHead(result.statusCode, {
    ...result.headers,
    "access-control-allow-origin": origin,
    vary: "origin",
    "access-control-allow-headers": "authorization, content-type",
    "access-control-allow-methods": "GET, POST, OPTIONS",
  });
  // One line per write, so a failed send can be traced on this machine.
  if (res.req.method === "POST") {
    console.log(`${new Date().toISOString()} POST ${res.req.url} ${result.statusCode}`);
  }
  res.end(result.body);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${port}`);
  const method = req.method ?? "GET";
  if (method === "OPTIONS") return send(res, { statusCode: 204, body: "" });

  let body: string | null = null;
  try {
    if (method === "POST") body = await readBody(req);
  } catch {
    return send(res, { statusCode: 413, body: '{"error":"photo"}' });
  }
  const event = {
    rawPath: url.pathname,
    body,
    queryStringParameters: Object.fromEntries(url.searchParams),
    requestContext: {
      // Behind a host's proxy the caller is the first forwarded address.
      http: { method, sourceIp: forwardedFor(req) ?? req.socket.remoteAddress ?? "unknown" },
    } as {
      http: { method: string; sourceIp: string };
      authorizer?: { jwt: { claims: Record<string, unknown> } };
    },
  };

  try {
    if (url.pathname === "/health") return send(res, { statusCode: 200, body: '{"ok":true}' });
    if (url.pathname === "/audio") return send(res, await audioApi.route(audioDeps, event));
    if (/^\/replays?(\/|$)/.test(url.pathname))
      return send(res, await replayApi.route(replayDeps, event));
    if (/^\/blankets(\/give|\/given)?$/.test(url.pathname))
      return send(res, await blanketsApi.route(blanketDeps, event));
    if (url.pathname === "/demo/session") return send(res, await demoApi.route(demoDeps, event));
    if (SIGNED_IN.test(url.pathname)) {
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      if (!token) return send(res, { statusCode: 401, body: '{"error":"sign in"}' });
      try {
        const claims = await verifier.verify(token);
        event.requestContext.authorizer = { jwt: { claims } };
      } catch {
        return send(res, { statusCode: 401, body: '{"error":"sign in"}' });
      }
      if (url.pathname.startsWith("/blankets/"))
        return send(res, await blanketsApi.route(blanketDeps, event));
      if (url.pathname === "/decisions") return send(res, await decideApi.route(decideDeps, event));
      if (url.pathname.startsWith("/stops/")) return send(res, await pinApi.route(pinDeps, event));
      return send(res, await nightApi.route(nightDeps, event));
    }
    return send(res, await publicApi.route(publicDeps, event));
  } catch (err) {
    console.error(err);
    return send(res, { statusCode: 500, body: '{"error":"server"}' });
  }
});

server.listen(port, () => console.log(`api on http://localhost:${port} using table ${table}`));
