import { App, Validations } from "aws-cdk-lib";
import { AwsSolutionsChecks } from "cdk-nag";
import { ApiStack } from "../lib/api-stack";
import { AuthStack } from "../lib/auth-stack";
import { DataStack } from "../lib/data-stack";
import { MapsStack } from "../lib/maps-stack";
import { WebStack } from "../lib/web-stack";

const app = new App();

const env = { account: process.env.CDK_DEFAULT_ACCOUNT, region: "ap-south-1" };

new DataStack(app, "BaseraData", { env });
const auth = new AuthStack(app, "BaseraAuth", { env });
new ApiStack(app, "BaseraApi", { env, userPool: auth.userPool, webClient: auth.webClient });
new WebStack(app, "BaseraWeb", { env });
new MapsStack(app, "BaseraMaps", { env, referers: ["http://localhost:3000/*"] });

Validations.of(app).addPlugins(new AwsSolutionsChecks(app, { verbose: true }));
