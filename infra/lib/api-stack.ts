import {
  CfnOutput,
  Duration,
  RemovalPolicy,
  Stack,
  type StackProps,
  Validations,
} from "aws-cdk-lib";
import { AccessLogFormat } from "aws-cdk-lib/aws-apigateway";
import {
  HttpApi,
  HttpMethod,
  HttpStage,
  LogGroupLogDestination,
} from "aws-cdk-lib/aws-apigatewayv2";
import { HttpUserPoolAuthorizer } from "aws-cdk-lib/aws-apigatewayv2-authorizers";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import type { UserPool, UserPoolClient } from "aws-cdk-lib/aws-cognito";
import { PolicyStatement, Role, ServicePrincipal } from "aws-cdk-lib/aws-iam";
import { Architecture, Code, Function, Runtime } from "aws-cdk-lib/aws-lambda";
import { LogGroup, RetentionDays } from "aws-cdk-lib/aws-logs";
import type { Construct } from "constructs";

export interface ApiStackProps extends StackProps {
  userPool: UserPool;
  webClient: UserPoolClient;
}

// Two small inline handlers prove the gateway, the authorizer and the
// throttle. The product handlers live in functions/ and run locally through
// scripts/dev-api.ts until this account can create Lambda functions.
const HEALTH = `exports.handler = async () => ({
  statusCode: 200,
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ ok: true }),
});`;

const ME = `exports.handler = async (event) => {
  const claims = event.requestContext?.authorizer?.jwt?.claims ?? {};
  const raw = claims["cognito:groups"] ?? "";
  const groups = Array.isArray(raw) ? raw : String(raw).replace(/^\\[|\\]$/g, "").split(/[ ,]+/).filter(Boolean);
  return {
    statusCode: 200,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: claims["cognito:username"] ?? claims.username ?? null, groups }),
  };
};`;

export class ApiStack extends Stack {
  readonly api: HttpApi;

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);

    this.api = new HttpApi(this, "Api", { apiName: "basera-api", createDefaultStage: false });

    const accessLogs = new LogGroup(this, "AccessLogs", {
      retention: RetentionDays.TWO_WEEKS,
      removalPolicy: RemovalPolicy.DESTROY,
    });
    new HttpStage(this, "DefaultStage", {
      httpApi: this.api,
      stageName: "$default",
      autoDeploy: true,
      // Low limits keep a flood of requests from turning into a bill.
      throttle: { rateLimit: 20, burstLimit: 40 },
      accessLogSettings: {
        destination: new LogGroupLogDestination(accessLogs),
        format: AccessLogFormat.jsonWithStandardFields(),
      },
    });

    const authorizer = new HttpUserPoolAuthorizer("Cognito", props.userPool, {
      userPoolClients: [props.webClient],
    });

    const health = this.inlineFunction("Health", HEALTH);
    const healthRoutes = this.api.addRoutes({
      path: "/health",
      methods: [HttpMethod.GET],
      integration: new HttpLambdaIntegration("HealthIntegration", health),
    });
    for (const route of healthRoutes) {
      Validations.of(route).acknowledge({
        id: "AwsSolutions::AwsSolutions-APIG4",
        reason: "Health check is public on purpose and returns no data.",
      });
    }

    const me = this.inlineFunction("Me", ME);
    this.api.addRoutes({
      path: "/me",
      methods: [HttpMethod.GET],
      integration: new HttpLambdaIntegration("MeIntegration", me),
      authorizer,
    });

    new CfnOutput(this, "ApiUrl", { value: this.api.apiEndpoint });
  }

  private inlineFunction(name: string, source: string): Function {
    const logGroup = new LogGroup(this, `${name}Logs`, {
      retention: RetentionDays.TWO_WEEKS,
      removalPolicy: RemovalPolicy.DESTROY,
    });
    const role = new Role(this, `${name}Role`, {
      assumedBy: new ServicePrincipal("lambda.amazonaws.com"),
    });
    role.addToPolicy(
      new PolicyStatement({
        actions: ["logs:CreateLogStream", "logs:PutLogEvents"],
        resources: [`${logGroup.logGroupArn}:*`],
      }),
    );
    Validations.of(role).acknowledge({
      id: "AwsSolutions-IAM5",
      reason: "Log streams are created at run time inside this function's own log group.",
    });
    const fn = new Function(this, name, {
      runtime: Runtime.NODEJS_22_X,
      architecture: Architecture.ARM_64,
      handler: "index.handler",
      code: Code.fromInline(source),
      memorySize: 128,
      timeout: Duration.seconds(5),
      role,
      logGroup,
    });
    Validations.of(fn).acknowledge({
      id: "AwsSolutions::AwsSolutions-L1",
      reason: "The plan pins every Lambda to Node.js 22.",
    });
    return fn;
  }
}
