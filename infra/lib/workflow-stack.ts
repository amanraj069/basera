import {
  CfnOutput,
  Duration,
  RemovalPolicy,
  Stack,
  type StackProps,
  Validations,
} from "aws-cdk-lib";
import { CfnGuardrail, CfnGuardrailVersion } from "aws-cdk-lib/aws-bedrock";
import { Alias } from "aws-cdk-lib/aws-kms";
import { LogGroup, RetentionDays } from "aws-cdk-lib/aws-logs";
import { Role, ServicePrincipal, PolicyStatement } from "aws-cdk-lib/aws-iam";
import { CfnSchedule } from "aws-cdk-lib/aws-scheduler";
import { Topic } from "aws-cdk-lib/aws-sns";
import { EmailSubscription } from "aws-cdk-lib/aws-sns-subscriptions";
import {
  Activity,
  DefinitionBody,
  LogLevel,
  StateMachine,
  StateMachineType,
} from "aws-cdk-lib/aws-stepfunctions";
import type { Construct } from "constructs";
import { nightDefinition } from "./night-definition";

export interface WorkflowStackProps extends StackProps {
  // Gets the escalation emails. Read from the local .env, never committed.
  alertEmail?: string;
}

// The NightWorkflow state machine, its escalation topic and the nightly
// schedules. The schedules stay disabled until the steps run on Lambda,
// because a laptop worker may be asleep at 22:00.
export class WorkflowStack extends Stack {
  constructor(scope: Construct, id: string, props: WorkflowStackProps) {
    super(scope, id, props);

    const workActivity = new Activity(this, "Work", { activityName: "basera-work" });
    const awaitActivity = new Activity(this, "Await", { activityName: "basera-await" });

    const topic = new Topic(this, "Escalations", {
      topicName: "basera-escalations",
      displayName: "Basera escalations",
      enforceSSL: true,
      masterKey: Alias.fromAliasName(this, "SnsKey", "alias/aws/sns"),
    });
    if (props.alertEmail) topic.addSubscription(new EmailSubscription(props.alertEmail));

    const logs = new LogGroup(this, "NightLogs", {
      logGroupName: "/aws/vendedlogs/states/basera-night",
      retention: RetentionDays.ONE_MONTH,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const machine = new StateMachine(this, "Night", {
      stateMachineName: "basera-night",
      stateMachineType: StateMachineType.STANDARD,
      definitionBody: DefinitionBody.fromString(
        JSON.stringify(
          nightDefinition({
            work: workActivity.activityArn,
            await: awaitActivity.activityArn,
            topic: topic.topicArn,
          }),
        ),
      ),
      timeout: Duration.hours(8),
      tracingEnabled: true,
      logs: { destination: logs, level: LogLevel.ALL, includeExecutionData: true },
    });
    topic.grantPublish(machine);
    Validations.of(machine).acknowledge({
      id: "AwsSolutions-IAM5",
      reason: "CDK adds the X-Ray and log delivery actions, which only accept a wildcard resource.",
    });

    const schedulerRole = new Role(this, "SchedulerRole", {
      assumedBy: new ServicePrincipal("scheduler.amazonaws.com"),
    });
    schedulerRole.addToPolicy(
      new PolicyStatement({
        actions: ["states:StartExecution"],
        resources: [machine.stateMachineArn],
      }),
    );

    // Off until the steps run on Lambda.
    const schedule = (name: string, cron: string, input: object) =>
      new CfnSchedule(this, name, {
        name: `basera-${name.toLowerCase()}`,
        state: "DISABLED",
        scheduleExpression: cron,
        scheduleExpressionTimezone: "Asia/Kolkata",
        flexibleTimeWindow: { mode: "OFF" },
        target: {
          arn: machine.stateMachineArn,
          roleArn: schedulerRole.roleArn,
          input: JSON.stringify(input),
        },
      });
    schedule("NightStart", "cron(0 22 * * ? *)", { table: "basera", demo: false });
    schedule("NightClose", "cron(0 4 * * ? *)", { table: "basera", close: true });

    // Wraps every crew briefing call to Nova Micro. Code still checks every
    // number afterwards in functions/briefing/check.ts.
    const filter = (type: string) => ({ type, inputStrength: "HIGH", outputStrength: "HIGH" });
    const guardrail = new CfnGuardrail(this, "BriefingGuardrail", {
      name: "basera-briefing",
      description: "Crew briefing: blocks harmful text in and out",
      blockedInputMessaging: "This briefing request was blocked.",
      blockedOutputsMessaging: "This briefing was blocked.",
      contentPolicyConfig: {
        filtersConfig: [
          filter("HATE"),
          filter("INSULTS"),
          filter("SEXUAL"),
          filter("VIOLENCE"),
          filter("MISCONDUCT"),
          { type: "PROMPT_ATTACK", inputStrength: "HIGH", outputStrength: "NONE" },
        ],
      },
    });
    const guardrailVersion = new CfnGuardrailVersion(this, "BriefingGuardrailVersion", {
      guardrailIdentifier: guardrail.attrGuardrailId,
      description: "Stage 7",
    });

    new CfnOutput(this, "GuardrailId", { value: guardrail.attrGuardrailId });
    new CfnOutput(this, "GuardrailVersion", { value: guardrailVersion.attrVersion });
    new CfnOutput(this, "StateMachineArn", { value: machine.stateMachineArn });
    new CfnOutput(this, "WorkActivityArn", { value: workActivity.activityArn });
    new CfnOutput(this, "AwaitActivityArn", { value: awaitActivity.activityArn });
    new CfnOutput(this, "EscalationTopicArn", { value: topic.topicArn });
  }
}
