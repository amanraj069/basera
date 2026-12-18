import { App } from "aws-cdk-lib";
import { Match, Template } from "aws-cdk-lib/assertions";
import { OpsStack } from "./ops-stack";

const template = Template.fromStack(
  new OpsStack(new App(), "Ops", { env: { account: "123456789012", region: "ap-south-1" } }),
);

describe("ops stack", () => {
  it("alarms on any failed or timed out night run and emails the escalation list", () => {
    template.hasResourceProperties("AWS::CloudWatch::Alarm", {
      AlarmName: "basera-night-run-failed",
      Threshold: 1,
      ComparisonOperator: "GreaterThanOrEqualToThreshold",
      TreatMissingData: "notBreaching",
      AlarmActions: ["arn:aws:sns:ap-south-1:123456789012:basera-escalations"],
      Metrics: Match.arrayWith([
        Match.objectLike({ Expression: "FILL(f, 0) + FILL(t, 0)" }),
        Match.objectLike({
          Id: "f",
          MetricStat: Match.objectLike({
            Metric: Match.objectLike({ MetricName: "ExecutionsFailed" }),
          }),
        }),
        Match.objectLike({
          Id: "t",
          MetricStat: Match.objectLike({
            Metric: Match.objectLike({ MetricName: "ExecutionsTimedOut" }),
          }),
        }),
      ]),
    });
  });

  it("has a dashboard that reads the last run from the workflow log", () => {
    const dash = Object.values(template.findResources("AWS::CloudWatch::Dashboard"))[0]!;
    expect(dash.Properties.DashboardName).toBe("basera-night");
    const body = JSON.stringify(dash.Properties.DashboardBody);
    expect(body).toContain("/aws/vendedlogs/states/basera-night");
    expect(body).toContain("Last run outcome");
    expect(body).toContain("ExecutionsStarted");
  });
});
