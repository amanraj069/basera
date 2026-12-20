import { CfnOutput, Stack, Validations, type StackProps } from "aws-cdk-lib";
import { Effect, ManagedPolicy, PolicyStatement, User } from "aws-cdk-lib/aws-iam";
import type { Construct } from "constructs";

// The identity the API and worker run as while they are hosted outside
// Lambda. It can do only what the handlers do: the two tables, the night
// workflow, the data bucket, speech, drive times, demo sign in and the
// briefing model. Its access key is made by hand in the console and lives
// only in the host's settings, never in this repo.
export interface HostStackProps extends StackProps {
  rawBucketName: string;
  userPoolId: string;
}

export class HostStack extends Stack {
  constructor(scope: Construct, id: string, props: HostStackProps) {
    super(scope, id, props);

    const arn = (service: string, resource: string) =>
      `arn:aws:${service}:${this.region}:${this.account}:${resource}`;
    const tables = ["basera", "basera-test"].map((t) => arn("dynamodb", `table/${t}`));
    const allow = (actions: string[], resources: string[]) =>
      new PolicyStatement({ effect: Effect.ALLOW, actions, resources });

    const user = new User(this, "Backend", { userName: "basera-backend" });
    const statements = [
      allow(
        [
          "dynamodb:GetItem",
          "dynamodb:BatchGetItem",
          "dynamodb:Query",
          "dynamodb:Scan",
          "dynamodb:PutItem",
          "dynamodb:UpdateItem",
          "dynamodb:DeleteItem",
          "dynamodb:BatchWriteItem",
          "dynamodb:ConditionCheckItem",
        ],
        [...tables, ...tables.map((t) => `${t}/index/*`)],
      ),
      allow(["states:StartExecution"], [arn("states", "stateMachine:basera-night")]),
      allow(
        ["states:DescribeExecution", "states:StopExecution"],
        [arn("states", "execution:basera-night:*")],
      ),
      allow(
        ["states:GetActivityTask"],
        [arn("states", "activity:basera-work"), arn("states", "activity:basera-await")],
      ),
      // A task token is the permission here. These calls take no resource.
      allow(["states:SendTaskSuccess", "states:SendTaskFailure"], ["*"]),
      allow(["s3:GetObject", "s3:PutObject"], [`arn:aws:s3:::${props.rawBucketName}/*`]),
      allow(["s3:ListBucket"], [`arn:aws:s3:::${props.rawBucketName}`]),
      // The officer may delete a report. Its photo goes with it, and only photos.
      allow(["s3:DeleteObject"], [`arn:aws:s3:::${props.rawBucketName}/photos/*`]),
      // Speech has no resource to name.
      allow(["polly:SynthesizeSpeech"], ["*"]),
      // Finds faces in a report photo so they can be covered. No resource to name.
      allow(["rekognition:DetectFaces"], ["*"]),
      allow(
        ["geo-routes:CalculateRouteMatrix", "geo-routes:CalculateRoutes"],
        [`arn:aws:geo-routes:${this.region}::provider/default`],
      ),
      allow(
        ["cognito-idp:AdminInitiateAuth"],
        [arn("cognito-idp", `userpool/${props.userPoolId}`)],
      ),
      allow(["ssm:GetParameter"], [arn("ssm", "parameter/basera/demo-users/*")]),
      // The briefing model, through the APAC inference profile, and its guardrail.
      allow(
        ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"],
        [
          arn("bedrock", "inference-profile/apac.amazon.nova-micro-v1:0"),
          "arn:aws:bedrock:*::foundation-model/amazon.nova-micro-v1:0",
        ],
      ),
      allow(["bedrock:ApplyGuardrail"], [arn("bedrock", "guardrail/*")]),
    ];
    // A managed policy, because an inline one is capped at 2048 bytes.
    const policy = new ManagedPolicy(this, "BackendPolicy", { statements, users: [user] });

    Validations.of(policy).acknowledge({
      id: "AwsSolutions-IAM5",
      reason:
        "Wildcards are limited to objects in one bucket, the indexes of two tables, executions of one state machine, one parameter path, the guardrails of this account, and calls that take no resource (speech, task tokens).",
    });

    new CfnOutput(this, "BackendUserName", { value: user.userName });
  }
}
