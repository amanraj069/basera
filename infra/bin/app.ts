import { App, Validations } from "aws-cdk-lib";
import { AwsSolutionsChecks } from "cdk-nag";
import { DataStack } from "../lib/data-stack";

const app = new App();

const env = { account: process.env.CDK_DEFAULT_ACCOUNT, region: "ap-south-1" };

new DataStack(app, "BaseraData", { env });

Validations.of(app).addPlugins(new AwsSolutionsChecks(app, { verbose: true }));
