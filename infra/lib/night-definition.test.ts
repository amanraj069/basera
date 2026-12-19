import { nightDefinition } from "./night-definition";

const def = nightDefinition({ work: "arn:work", await: "arn:await", topic: "arn:topic" });

type States = Record<string, Record<string, unknown>>;

// Every Next, Default and Catch target must exist in the same scope.
function check(scope: { StartAt: string; States: States }, path: string): string[] {
  const names = new Set(Object.keys(scope.States));
  const bad: string[] = [];
  if (!names.has(scope.StartAt)) bad.push(`${path}: StartAt ${scope.StartAt}`);
  for (const [name, s] of Object.entries(scope.States)) {
    const targets = [
      s.Next,
      s.Default,
      ...((s.Choices as { Next: string }[] | undefined) ?? []).map((c) => c.Next),
      ...((s.Catch as { Next: string }[] | undefined) ?? []).map((c) => c.Next),
    ].filter(Boolean) as string[];
    for (const t of targets) if (!names.has(t)) bad.push(`${path}.${name} -> ${t}`);
    const inner = s.ItemProcessor as { StartAt: string; States: States } | undefined;
    if (inner) bad.push(...check(inner, `${path}.${name}`));
  }
  return bad;
}

function all(scope: { States: States }): Record<string, Record<string, unknown>> {
  const out: Record<string, Record<string, unknown>> = {};
  for (const [name, s] of Object.entries(scope.States)) {
    out[name] = s;
    const inner = s.ItemProcessor as { States: States } | undefined;
    if (inner) Object.assign(out, all(inner));
  }
  return out;
}

describe("night workflow definition", () => {
  const states = all(def as unknown as { States: States });

  it("links every state", () => {
    expect(check(def as unknown as { StartAt: string; States: States }, "Night")).toEqual([]);
  });

  it("writes the briefing after the crew accepts, and never blocks the stops on it", () => {
    expect(states.CrewAccept!.Next).toBe("Briefing");
    expect(states.CrewAcceptAgain!.Next).toBe("Briefing");
    expect(states.Briefing).toMatchObject({
      Resource: "arn:work",
      Parameters: { op: "briefing" },
      ResultPath: null,
      Next: "Stops",
    });
    expect(states.Briefing!.Catch).toEqual([
      { ErrorEquals: ["States.ALL"], ResultPath: "$.briefingError", Next: "Stops" },
    ]);
  });

  it("tries a failed step again and never lets a failed alert end the night", () => {
    expect(states.BuildPlan!.Retry).toEqual([
      expect.objectContaining({
        ErrorEquals: ["States.Timeout", "States.TaskFailed"],
        MaxAttempts: 2,
      }),
    ]);
    const alerts = Object.values(states).filter(
      (s) => s.Resource === "arn:aws:states:::sns:publish",
    );
    expect(alerts.length).toBeGreaterThan(0);
    for (const s of alerts) {
      expect(s.Retry).toEqual([expect.objectContaining({ ErrorEquals: ["States.ALL"] })]);
      // A failed alert carries on to the same state a sent one does.
      expect(s.Catch).toEqual([
        expect.objectContaining({ ErrorEquals: ["States.ALL"], Next: s.Next }),
      ]);
    }
  });

  it("times every wait from the moment the workflow enters it", () => {
    for (const name of ["OfficerApproval", "CrewAccept", "CrewAtStop", "CaretakerConfirm"])
      expect(states[name]!.Parameters).toMatchObject({ "enteredAt.$": "$$.State.EnteredTime" });
  });

  it("puts a timeout on every wait for a person", () => {
    for (const name of ["OfficerApproval", "CrewAccept", "CrewAtStop", "CaretakerConfirm"]) {
      expect(states[name]).toMatchObject({ Resource: "arn:await" });
      expect(states[name]!.TimeoutSecondsPath).toMatch(/^\$\.timeouts\./);
      expect(states[name]!.Catch).toEqual([
        expect.objectContaining({ ErrorEquals: ["States.Timeout"] }),
      ]);
    }
  });

  it("revisits only on a severe night and only once", () => {
    expect(states.RevisitCheck).toMatchObject({
      Choices: [
        {
          And: [
            { Variable: "$.revisits", BooleanEquals: true },
            { Variable: "$.revisit", BooleanEquals: false },
          ],
          Next: "QueueRevisit",
        },
      ],
    });
    expect(states.WaitUntil0200).toMatchObject({ TimestampPath: "$.revisitAt" });
  });

  it("ends a medical handoff without a caretaker confirm", () => {
    const choices = states.AtStopOutcome!.Choices as { StringEquals: string; Next: string }[];
    expect(choices.find((c) => c.StringEquals === "medical")?.Next).toBe("StopDone");
  });
});
