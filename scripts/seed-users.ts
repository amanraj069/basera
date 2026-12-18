// Creates the seven demo users, one per seat in a night and two volunteers, and keeps their
// passwords in SSM Parameter Store. Safe to run again. Never prints a password.
//
// Usage: AWS_PROFILE=basera USER_POOL_ID=<id> pnpm seed

import { randomInt } from "node:crypto";
import {
  AdminAddUserToGroupCommand,
  AdminCreateUserCommand,
  AdminGetUserCommand,
  AdminSetUserPasswordCommand,
  CognitoIdentityProviderClient,
  UserNotFoundException,
} from "@aws-sdk/client-cognito-identity-provider";
import {
  GetParameterCommand,
  ParameterNotFound,
  PutParameterCommand,
  SSMClient,
} from "@aws-sdk/client-ssm";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import { keys } from "../shared/keys";
import { CARETAKER_SHELTERS } from "../shared/night";

const REGION = "ap-south-1";
export const PARAM_PREFIX = "/basera/demo-users/";

export const DEMO_USERS = [
  { username: "officer1", group: "officer" },
  { username: "crew1", group: "crew" },
  { username: "crew2", group: "crew" },
  { username: "caretaker1", group: "caretaker" },
  { username: "caretaker2", group: "caretaker" },
  // Two volunteers, so one bundle can be claimed twice at once.
  { username: "volunteer1", group: "volunteer" },
  { username: "volunteer2", group: "volunteer" },
] as const;

const SETS = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnopqrstuvwxyz", "23456789", "!#%+=?@^_"];

// 24 characters with at least one from each set, to meet the pool policy.
export function makePassword(length = 24): string {
  const all = SETS.join("");
  const chars = SETS.map((set) => set[randomInt(set.length)]!);
  while (chars.length < length) chars.push(all[randomInt(all.length)]!);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join("");
}

async function main() {
  const poolId = process.env.USER_POOL_ID;
  if (!poolId) throw new Error("Set USER_POOL_ID to the BaseraAuth UserPoolId output");

  const cognito = new CognitoIdentityProviderClient({ region: REGION });
  const ssm = new SSMClient({ region: REGION });

  for (const { username, group } of DEMO_USERS) {
    const name = `${PARAM_PREFIX}${username}`;
    const exists = await cognito
      .send(new AdminGetUserCommand({ UserPoolId: poolId, Username: username }))
      .then(() => true)
      .catch((err) => {
        if (err instanceof UserNotFoundException) return false;
        throw err;
      });
    const stored = await ssm
      .send(new GetParameterCommand({ Name: name }))
      .then(() => true)
      .catch((err) => {
        if (err instanceof ParameterNotFound) return false;
        throw err;
      });

    if (!exists) {
      await cognito.send(
        new AdminCreateUserCommand({
          UserPoolId: poolId,
          Username: username,
          MessageAction: "SUPPRESS",
        }),
      );
    }
    // A user without a stored password gets a fresh one.
    if (!exists || !stored) {
      const password = makePassword();
      await cognito.send(
        new AdminSetUserPasswordCommand({
          UserPoolId: poolId,
          Username: username,
          Password: password,
          Permanent: true,
        }),
      );
      await ssm.send(
        new PutParameterCommand({
          Name: name,
          Value: password,
          Type: "SecureString",
          Overwrite: true,
        }),
      );
    }
    await cognito.send(
      new AdminAddUserToGroupCommand({ UserPoolId: poolId, Username: username, GroupName: group }),
    );
    console.log(
      `${username}: ${exists ? "exists" : "created"}, group ${group}, password in ${name}`,
    );
  }

  // Each caretaker account looks after one shelter.
  const table = process.env.TABLE_NAME;
  if (table) {
    const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION }));
    for (const [username, shelter] of Object.entries(CARETAKER_SHELTERS)) {
      await ddb.send(
        new PutCommand({ TableName: table, Item: { ...keys.user(username), shelter } }),
      );
      console.log(`${username}: looks after shelter ${shelter} in ${table}`);
    }
  }
}

if (process.argv[1]?.endsWith("seed-users.ts")) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
