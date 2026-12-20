import { existsSync } from "node:fs";
import { App, Validations } from "aws-cdk-lib";
import { AwsSolutionsChecks } from "cdk-nag";
import { ApiStack } from "../lib/api-stack";
import { AuthStack } from "../lib/auth-stack";
import { DataStack } from "../lib/data-stack";
import { HostStack } from "../lib/host-stack";
import { MapsStack } from "../lib/maps-stack";
import { OpsStack } from "../lib/ops-stack";
import { WebStack } from "../lib/web-stack";
import { WorkflowStack } from "../lib/workflow-stack";

// Local settings such as the escalation email live in the gitignored .env.
if (existsSync("../.env")) process.loadEnvFile("../.env");

const app = new App();

const env = { account: process.env.CDK_DEFAULT_ACCOUNT, region: "ap-south-1" };

new DataStack(app, "BaseraData", { env });
const auth = new AuthStack(app, "BaseraAuth", { env });
new ApiStack(app, "BaseraApi", { env, userPool: auth.userPool, webClient: auth.webClient });
new WebStack(app, "BaseraWeb", { env });
// The map key only works from these pages. WEB_ORIGIN lists the hosted
// sites, split by commas, and is set in .env once they exist.
const referers = new Set(["http://localhost:3000/*"]);
for (const site of (process.env.WEB_ORIGIN ?? "").split(",")) {
  const origin = site.trim().replace(/\/+$/, "");
  if (origin) referers.add(`${origin}/*`);
}
new MapsStack(app, "BaseraMaps", { env, referers: [...referers] });
new WorkflowStack(app, "BaseraWorkflow", { env, alertEmail: process.env.ALERT_EMAIL });
new OpsStack(app, "BaseraOps", { env });
// Only while the API and worker run on a host outside Lambda. Needs the
// names that `pnpm env:write` puts in .env.
if (process.env.RAW_BUCKET && process.env.USER_POOL_ID) {
  new HostStack(app, "BaseraHost", {
    env,
    rawBucketName: process.env.RAW_BUCKET,
    userPoolId: process.env.USER_POOL_ID,
  });
}

Validations.of(app).addPlugins(new AwsSolutionsChecks(app, { verbose: true }));
