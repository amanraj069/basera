// The night workflow in Amazon States Language.
// "work" steps are done straight away by a worker. "await" steps hold a task
// token until a person answers through the decision API, or the timeout runs
// out. Both are activities for now and become Lambda tasks once Lambda is
// available, with the same inputs.

export interface NightArns {
  work: string;
  await: string;
  topic: string;
}

type State = Record<string, unknown>;

const ctx = {
  "table.$": "$.table",
  "night.$": "$.night",
  "runId.$": "$.runId",
};

// A step that fails or times out is tried again with a growing pause, so
// one throttled call does not end the night. Every step is safe to repeat.
const RETRY = [
  {
    ErrorEquals: ["States.Timeout", "States.TaskFailed"],
    MaxAttempts: 2,
    IntervalSeconds: 5,
    BackoffRate: 2,
  },
];

function work(arns: NightArns, op: string, params: State, next: State): State {
  return {
    Type: "Task",
    Resource: arns.work,
    Parameters: { op, ...ctx, ...params },
    TimeoutSeconds: 300,
    Retry: RETRY,
    ...next,
  };
}

function wait(
  arns: NightArns,
  kind: string,
  timeoutPath: string,
  params: State,
  resultPath: string,
  onTimeout: string,
  next: State,
): State {
  return {
    Type: "Task",
    Resource: arns.await,
    // The wait is timed from the moment this state is entered, so the
    // deadline shown to a person is the one the workflow really keeps.
    Parameters: {
      kind,
      ...ctx,
      "timeout.$": timeoutPath,
      "enteredAt.$": "$$.State.EnteredTime",
      ...params,
    },
    TimeoutSecondsPath: timeoutPath,
    ResultPath: resultPath,
    Catch: [{ ErrorEquals: ["States.Timeout"], ResultPath: "$.timedOut", Next: onTimeout }],
    ...next,
  };
}

function alert(arns: NightArns, message: State, next: string): State {
  return {
    Type: "Task",
    Resource: "arn:aws:states:::sns:publish",
    Parameters: { TopicArn: arns.topic, ...message },
    ResultPath: null,
    Retry: [{ ErrorEquals: ["States.ALL"], MaxAttempts: 3, IntervalSeconds: 2, BackoffRate: 2 }],
    // The escalation is already saved on the stop. An email that cannot
    // be sent must not stop the rest of the night.
    Catch: [{ ErrorEquals: ["States.ALL"], ResultPath: "$.alertError", Next: next }],
    Next: next,
  };
}

// One stop, visited by its van: CrewAtStop, then the three outcomes.
function stopStates(arns: NightArns): State {
  const at = { "van.$": "$.van", "stop.$": "$.stop", "revisit.$": "$.revisit" };
  return {
    StartAt: "CrewAtStop",
    States: {
      CrewAtStop: wait(arns, "atstop", "$.timeouts.atStop", at, "$.atStop", "StopTimedOut", {
        Next: "AtStopOutcome",
      }),
      StopTimedOut: work(
        arns,
        "record",
        { event: "stop_timeout", ...at },
        { ResultPath: null, Next: "EscalateStop" },
      ),
      EscalateStop: alert(
        arns,
        {
          "Message.$":
            "States.Format('Basera night {}: van {} stop {} escalated. Demo run: {}.', $.night, $.van, $.stop, $.demo)",
          Subject: "Basera stop escalated",
        },
        "StopDone",
      ),
      AtStopOutcome: {
        Type: "Choice",
        Choices: [
          { Variable: "$.atStop.outcome", StringEquals: "picked_up", Next: "CaretakerConfirm" },
          { Variable: "$.atStop.outcome", StringEquals: "refused", Next: "RevisitCheck" },
          // Needs a doctor leaves the shelter run. Never counted as sheltered.
          { Variable: "$.atStop.outcome", StringEquals: "medical", Next: "StopDone" },
        ],
        Default: "StopDone",
      },
      RevisitCheck: {
        Type: "Choice",
        Choices: [
          {
            And: [
              { Variable: "$.revisits", BooleanEquals: true },
              { Variable: "$.revisit", BooleanEquals: false },
            ],
            Next: "QueueRevisit",
          },
        ],
        Default: "StopDone",
      },
      QueueRevisit: work(
        arns,
        "record",
        { event: "queue_revisit", ...at },
        { ResultPath: null, Next: "RevisitWaitKind" },
      ),
      RevisitWaitKind: {
        Type: "Choice",
        Choices: [{ Variable: "$.demo", BooleanEquals: true, Next: "WaitDemo" }],
        Default: "WaitUntil0200",
      },
      WaitDemo: { Type: "Wait", SecondsPath: "$.timeouts.revisitWait", Next: "StartRevisit" },
      WaitUntil0200: { Type: "Wait", TimestampPath: "$.revisitAt", Next: "StartRevisit" },
      // One revisit per stop: the same van goes back once.
      StartRevisit: { Type: "Pass", Result: true, ResultPath: "$.revisit", Next: "CrewAtStop" },
      CaretakerConfirm: wait(
        arns,
        "confirm",
        "$.timeouts.confirm",
        { ...at, "tries.$": "$.tries" },
        "$.confirm",
        "Reroute",
        { Next: "ConfirmOutcome" },
      ),
      ConfirmOutcome: {
        Type: "Choice",
        Choices: [{ Variable: "$.confirm.outcome", StringEquals: "bed_given", Next: "StopDone" }],
        Default: "Reroute",
      },
      Reroute: work(
        arns,
        "record",
        { event: "confirm_failed", ...at, "tries.$": "$.tries" },
        { ResultPath: "$.reroute", Next: "RerouteChoice" },
      ),
      RerouteChoice: {
        Type: "Choice",
        Choices: [{ Variable: "$.reroute.escalated", BooleanEquals: true, Next: "EscalateStop" }],
        Default: "NextShelter",
      },
      NextShelter: {
        Type: "Pass",
        InputPath: "$.reroute.tries",
        ResultPath: "$.tries",
        Next: "CaretakerConfirm",
      },
      StopDone: { Type: "Succeed" },
    },
  };
}

// One van: the crew accepts, or the run is reassigned once, then each stop in turn.
function vanStates(arns: NightArns): State {
  const van = { "van.$": "$.van" };
  return {
    StartAt: "CrewAccept",
    States: {
      CrewAccept: wait(
        arns,
        "accept",
        "$.timeouts.accept",
        { ...van, attempt: 1 },
        "$.accept",
        "Reassign",
        { Next: "Briefing" },
      ),
      Reassign: work(arns, "reassign", van, { ResultPath: null, Next: "CrewAcceptAgain" }),
      CrewAcceptAgain: wait(
        arns,
        "accept",
        "$.timeouts.accept",
        { ...van, attempt: 2 },
        "$.accept",
        "VanUnaccepted",
        { Next: "Briefing" },
      ),
      // Written once the crew accepts. A failed briefing never holds up the stops.
      Briefing: work(arns, "briefing", van, {
        ResultPath: null,
        Next: "Stops",
        Catch: [{ ErrorEquals: ["States.ALL"], ResultPath: "$.briefingError", Next: "Stops" }],
      }),
      VanUnaccepted: work(
        arns,
        "record",
        { event: "van_unaccepted", ...van },
        { ResultPath: null, Next: "EscalateVan" },
      ),
      EscalateVan: alert(
        arns,
        {
          "Message.$":
            "States.Format('Basera night {}: no crew accepted van {}. Its stops are escalated. Demo run: {}.', $.night, $.van, $.demo)",
          Subject: "Basera van not accepted",
        },
        "VanDone",
      ),
      Stops: {
        Type: "Map",
        ItemsPath: "$.stops",
        MaxConcurrency: 1,
        ItemSelector: {
          "van.$": "$$.Map.Item.Value.van",
          "stop.$": "$$.Map.Item.Value.stop",
          revisit: false,
          tries: 1,
          ...ctx,
          "demo.$": "$.demo",
          "revisits.$": "$.revisits",
          "timeouts.$": "$.timeouts",
          "revisitAt.$": "$.revisitAt",
        },
        ItemProcessor: { ProcessorConfig: { Mode: "INLINE" }, ...stopStates(arns) },
        ResultPath: null,
        Next: "VanDone",
      },
      VanDone: { Type: "Succeed" },
    },
  };
}

export function nightDefinition(arns: NightArns) {
  return {
    Comment: "Basera night: plan, approve, crews, stops, revisits, tally",
    StartAt: "Route",
    States: {
      // The 04:00 schedule starts a run with close set, to end the night.
      Route: {
        Type: "Choice",
        Choices: [
          {
            And: [
              { Variable: "$.close", IsPresent: true },
              { Variable: "$.close", BooleanEquals: true },
            ],
            Next: "CloseNight",
          },
        ],
        Default: "BuildPlan",
      },
      CloseNight: {
        Type: "Task",
        Resource: arns.work,
        Parameters: { op: "tally", "table.$": "$.table", close: true },
        TimeoutSeconds: 300,
        Retry: RETRY,
        End: true,
      },
      BuildPlan: {
        Type: "Task",
        Resource: arns.work,
        Parameters: {
          op: "buildPlan",
          "input.$": "$",
          "runId.$": "$$.Execution.Name",
          "executionArn.$": "$$.Execution.Id",
        },
        TimeoutSeconds: 300,
        Retry: RETRY,
        Next: "AnyStops",
      },
      AnyStops: {
        Type: "Choice",
        Choices: [{ Variable: "$.stopCount", NumericGreaterThan: 0, Next: "OfficerApproval" }],
        Default: "Tally",
      },
      OfficerApproval: wait(
        arns,
        "approval",
        "$.timeouts.approval",
        { attempt: 1 },
        "$.approval",
        "ApprovalLate",
        { Next: "Vans" },
      ),
      ApprovalLate: alert(
        arns,
        {
          "Message.$":
            "States.Format('Basera night {}: the plan is not approved yet. Demo run: {}.', $.night, $.demo)",
          Subject: "Basera plan waiting",
        },
        "OfficerApprovalAgain",
      ),
      OfficerApprovalAgain: wait(
        arns,
        "approval",
        "$.timeouts.approval",
        { attempt: 2 },
        "$.approval",
        "Tally",
        { Next: "Vans" },
      ),
      Vans: {
        Type: "Map",
        ItemsPath: "$.vans",
        ItemSelector: {
          "van.$": "$$.Map.Item.Value.van",
          "stops.$": "$$.Map.Item.Value.stops",
          ...ctx,
          "demo.$": "$.demo",
          "revisits.$": "$.revisits",
          "timeouts.$": "$.timeouts",
          "revisitAt.$": "$.revisitAt",
        },
        ItemProcessor: { ProcessorConfig: { Mode: "INLINE" }, ...vanStates(arns) },
        ResultPath: null,
        Next: "Tally",
      },
      // Any stop still open here is escalated by the tally.
      Tally: work(arns, "tally", {}, { ResultPath: "$.tally", Next: "NightDone" }),
      NightDone: { Type: "Succeed" },
    },
  };
}
