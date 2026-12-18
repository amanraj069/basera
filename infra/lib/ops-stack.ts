import { CfnOutput, Duration, Stack, type StackProps } from "aws-cdk-lib";
import {
  Alarm,
  ComparisonOperator,
  Dashboard,
  GraphWidget,
  LogQueryWidget,
  MathExpression,
  Metric,
  SingleValueWidget,
  TextWidget,
  TreatMissingData,
} from "aws-cdk-lib/aws-cloudwatch";
import { SnsAction } from "aws-cdk-lib/aws-cloudwatch-actions";
import { Topic } from "aws-cdk-lib/aws-sns";
import type { Construct } from "constructs";

// Night operations: one dashboard for the last run and an alarm on any
// failed or timed out execution. Refers to the workflow by name, so this
// stack can change without touching the others.
export class OpsStack extends Stack {
  constructor(scope: Construct, id: string, props: StackProps) {
    super(scope, id, props);

    const machineArn = `arn:aws:states:${this.region}:${this.account}:stateMachine:basera-night`;
    const logGroup = "/aws/vendedlogs/states/basera-night";
    const topic = Topic.fromTopicArn(
      this,
      "Escalations",
      `arn:aws:sns:${this.region}:${this.account}:basera-escalations`,
    );

    const states = (metricName: string, statistic = "Sum") =>
      new Metric({
        namespace: "AWS/States",
        metricName,
        dimensionsMap: { StateMachineArn: machineArn },
        statistic,
        period: Duration.minutes(5),
      });
    const awaitActivity = (metricName: string) =>
      new Metric({
        namespace: "AWS/States",
        metricName,
        dimensionsMap: {
          ActivityArn: `arn:aws:states:${this.region}:${this.account}:activity:basera-await`,
        },
        statistic: "Sum",
        period: Duration.minutes(5),
      });
    const started = states("ExecutionsStarted");
    const succeeded = states("ExecutionsSucceeded");
    const failed = states("ExecutionsFailed");
    const timedOut = states("ExecutionsTimedOut");
    const aborted = states("ExecutionsAborted");

    // Any failed or timed out night run emails the escalation list.
    const broken = new Alarm(this, "NightRunFailed", {
      alarmName: "basera-night-run-failed",
      alarmDescription: "A Basera night run failed or timed out. Open the basera-night dashboard.",
      metric: new MathExpression({
        expression: "FILL(f, 0) + FILL(t, 0)",
        usingMetrics: { f: failed, t: timedOut },
        period: Duration.minutes(5),
        label: "Failed or timed out runs",
      }),
      threshold: 1,
      evaluationPeriods: 1,
      comparisonOperator: ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: TreatMissingData.NOT_BREACHING,
    });
    broken.addAlarmAction(new SnsAction(topic));

    const dashboard = new Dashboard(this, "Night", {
      dashboardName: "basera-night",
      defaultInterval: Duration.days(1),
    });
    dashboard.addWidgets(
      new TextWidget({
        markdown:
          "## Basera night runs\nThe night workflow `basera-night`, its waits for people and its escalations. The last run's outcome is read from the workflow log.",
        width: 24,
        height: 2,
      }),
    );
    dashboard.addWidgets(
      new SingleValueWidget({
        title: "Runs in this period",
        metrics: [started, succeeded, failed, timedOut, aborted],
        setPeriodToTimeRange: true,
        width: 12,
        height: 5,
      }),
      new GraphWidget({
        title: "Run length",
        left: [states("ExecutionTime", "Average"), states("ExecutionTime", "Maximum")],
        width: 12,
        height: 5,
      }),
    );
    dashboard.addWidgets(
      new LogQueryWidget({
        title: "Last run outcome",
        logGroupNames: [logGroup],
        queryLines: [
          "fields @timestamp, execution_arn, details.output",
          'filter type in ["ExecutionSucceeded", "ExecutionFailed", "ExecutionAborted", "ExecutionTimedOut"]',
          "sort @timestamp desc",
          "limit 3",
        ],
        width: 24,
        height: 5,
      }),
    );
    dashboard.addWidgets(
      new LogQueryWidget({
        title: "Last run steps, newest first",
        logGroupNames: [logGroup],
        queryLines: [
          "fields @timestamp, type, details.name",
          'filter type in ["TaskStateEntered", "ChoiceStateEntered", "WaitStateEntered", "TaskTimedOut", "ExecutionStarted", "ExecutionSucceeded", "ExecutionFailed"]',
          "sort @timestamp desc",
          "limit 60",
        ],
        width: 12,
        height: 8,
      }),
      new GraphWidget({
        title: "Waits for people: answered and timed out",
        left: [awaitActivity("ActivitiesSucceeded"), awaitActivity("ActivitiesTimedOut")],
        width: 12,
        height: 4,
      }),
      new GraphWidget({
        title: "Escalation emails sent",
        left: [
          new Metric({
            namespace: "AWS/SNS",
            metricName: "NumberOfMessagesPublished",
            dimensionsMap: { TopicName: "basera-escalations" },
            statistic: "Sum",
            period: Duration.minutes(5),
          }),
        ],
        width: 12,
        height: 4,
      }),
    );

    new CfnOutput(this, "DashboardUrl", {
      value: `https://${this.region}.console.aws.amazon.com/cloudwatch/home?region=${this.region}#dashboards:name=basera-night`,
    });
    new CfnOutput(this, "AlarmName", { value: broken.alarmName });
  }
}
