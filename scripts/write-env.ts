// Writes .env (scripts and local API) and web/.env.local (web app) from the
// deployed stacks. Holds names and IDs only, never passwords or secret keys.
// The map key is a browser key limited to map tiles on allowed sites.
//
// Usage: AWS_PROFILE=basera pnpm env:write

import { writeFile } from "node:fs/promises";
import { CloudFormationClient, DescribeStacksCommand } from "@aws-sdk/client-cloudformation";
import { DescribeKeyCommand, LocationClient } from "@aws-sdk/client-location";

const REGION = "ap-south-1";

async function outputs(cf: CloudFormationClient, stack: string): Promise<Record<string, string>> {
  const out = await cf.send(new DescribeStacksCommand({ StackName: stack }));
  const list = out.Stacks?.[0]?.Outputs ?? [];
  return Object.fromEntries(list.map((o) => [o.OutputKey!, o.OutputValue!]));
}

export function envFile(values: Record<string, string>): string {
  return (
    Object.entries(values)
      .map(([k, v]) => `${k}=${v}`)
      .join("\n") + "\n"
  );
}

async function main() {
  const cf = new CloudFormationClient({ region: REGION });
  const data = await outputs(cf, "BaseraData");
  const auth = await outputs(cf, "BaseraAuth");
  const maps = await outputs(cf, "BaseraMaps");
  const flow = await outputs(cf, "BaseraWorkflow");
  const key = await new LocationClient({ region: REGION }).send(
    new DescribeKeyCommand({ KeyName: maps.MapKeyName }),
  );

  const root = {
    AWS_PROFILE: process.env.AWS_PROFILE ?? "basera",
    AWS_REGION: REGION,
    RAW_BUCKET: data.RawBucketName!,
    TABLE_NAME: data.TableName!,
    TEST_TABLE_NAME: data.TestTableName!,
    USER_POOL_ID: auth.UserPoolId!,
    WEB_CLIENT_ID: auth.WebClientId!,
    DEMO_CLIENT_ID: auth.DemoClientId!,
    API_PORT: "4000",
    STATE_MACHINE_ARN: flow.StateMachineArn!,
    WORK_ACTIVITY_ARN: flow.WorkActivityArn!,
    AWAIT_ACTIVITY_ARN: flow.AwaitActivityArn!,
    GUARDRAIL_ID: flow.GuardrailId ?? "",
    GUARDRAIL_VERSION: flow.GuardrailVersion ?? "",
    // Kept from the existing .env: where escalation emails go, the hosted
    // sites and the optional second briefing writer.
    ...Object.fromEntries(
      ["ALERT_EMAIL", "WEB_ORIGIN", "WRITER_URL", "WRITER_KEY", "WRITER_MODEL"]
        .filter((k) => process.env[k])
        .map((k) => [k, process.env[k]!]),
    ),
  };
  const web = {
    NEXT_PUBLIC_API_URL: "http://localhost:4000",
    NEXT_PUBLIC_REGION: REGION,
    NEXT_PUBLIC_MAP_KEY: key.Key!,
    NEXT_PUBLIC_USER_POOL_ID: auth.UserPoolId!,
    NEXT_PUBLIC_WEB_CLIENT_ID: auth.WebClientId!,
  };

  await writeFile(".env", envFile(root));
  await writeFile("web/.env.local", envFile(web));
  console.log(`wrote .env (${Object.keys(root).join(", ")})`);
  console.log(`wrote web/.env.local (${Object.keys(web).join(", ")})`);
}

if (process.argv[1]?.endsWith("write-env.ts")) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
