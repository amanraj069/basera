import { existsSync } from "node:fs";
import { App, Validations } from "aws-cdk-lib";
import { AwsSolutionsChecks } from "cdk-nag";
import { ApiStack } from "../lib/api-stack";
import { AuthStack } from "../lib/auth-stack";
import { DataStack } from "../lib/data-stack";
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
// The map key only works from these pages. WEB_ORIGIN is the hosted site,
// set in .env once the distribution exists.
const referers = new Set(["http://localhost:3000/*"]);
if (process.env.WEB_ORIGIN) referers.add(`${process.env.WEB_ORIGIN.replace(/\/+$/, "")}/*`);
new MapsStack(app, "BaseraMaps", { env, referers: [...referers] });
new WorkflowStack(app, "BaseraWorkflow", { env, alertEmail: process.env.ALERT_EMAIL });
new OpsStack(app, "BaseraOps", { env });

Validations.of(app).addPlugins(new AwsSolutionsChecks(app, { verbose: true }));
