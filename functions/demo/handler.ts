// "Try a role": signs a visitor in as one of the seeded demo users.
//   POST /demo/session  { user }
// The password stays in SSM and never reaches the browser. Only the seven
// seeded demo accounts can be used here.

import {
  AdminInitiateAuthCommand,
  CognitoIdentityProviderClient,
} from "@aws-sdk/client-cognito-identity-provider";
import { GetParameterCommand, SSMClient } from "@aws-sdk/client-ssm";
import { z } from "zod";

const REGION = "ap-south-1";
export const DEMO_USERS = {
  officer1: "officer",
  crew1: "crew",
  crew2: "crew",
  caretaker1: "caretaker",
  caretaker2: "caretaker",
  volunteer1: "volunteer",
  volunteer2: "volunteer",
} as const;

export interface Deps {
  ssm: Pick<SSMClient, "send">;
  cognito: Pick<CognitoIdentityProviderClient, "send">;
  userPoolId: string;
  clientId: string;
}

const input = z.object({ user: z.enum(Object.keys(DEMO_USERS) as [keyof typeof DEMO_USERS]) });

const json = (statusCode: number, body: unknown) => ({
  statusCode,
  headers: { "content-type": "application/json", "cache-control": "no-store" },
  body: JSON.stringify(body),
});

export async function route(
  deps: Deps,
  event: { rawPath: string; body?: string | null; requestContext: { http: { method: string } } },
) {
  if (event.requestContext.http.method !== "POST" || event.rawPath !== "/demo/session") {
    return json(404, { error: "not found" });
  }
  let parsed;
  try {
    parsed = input.safeParse(JSON.parse(event.body ?? ""));
  } catch {
    return json(400, { error: "invalid" });
  }
  if (!parsed.success) return json(400, { error: "invalid" });
  const { user } = parsed.data;

  const param = await deps.ssm.send(
    new GetParameterCommand({ Name: `/basera/demo-users/${user}`, WithDecryption: true }),
  );
  const out = await deps.cognito.send(
    new AdminInitiateAuthCommand({
      UserPoolId: deps.userPoolId,
      ClientId: deps.clientId,
      AuthFlow: "ADMIN_USER_PASSWORD_AUTH",
      AuthParameters: { USERNAME: user, PASSWORD: param.Parameter!.Value! },
    }),
  );
  const auth = out.AuthenticationResult!;
  return json(200, {
    user,
    role: DEMO_USERS[user],
    accessToken: auth.AccessToken,
    expiresAt: Date.now() + (auth.ExpiresIn ?? 3600) * 1000,
  });
}

export function defaultDeps(): Deps {
  return {
    ssm: new SSMClient({ region: REGION }),
    cognito: new CognitoIdentityProviderClient({ region: REGION }),
    userPoolId: process.env.USER_POOL_ID!,
    clientId: process.env.DEMO_CLIENT_ID!,
  };
}

export const handler = async (event: Parameters<typeof route>[1]) => route(defaultDeps(), event);
