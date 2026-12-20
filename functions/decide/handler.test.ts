import { FakeTable } from "../testing/fakeTable";
import { keys } from "../../shared/keys";
import { record, storeToken } from "../workflow/steps";
import { route, type DecideEvent, type Deps } from "./handler";

const NIGHT = "2026-12-17";
const RUN = "run1";
let clock = new Date("2026-12-17T17:00:00Z");

function setup() {
  clock = new Date("2026-12-17T17:00:00Z");
  const table = new FakeTable();
  table.put({ ...keys.nightRun(NIGHT), type: "NightRun", runId: RUN });
  table.put({ ...keys.van(NIGHT, 1), type: "Van", crew: "crew1", runId: RUN });
  table.put({
    ...keys.stop(NIGHT, 1, 1),
    type: "Stop",
    runId: RUN,
    van: 1,
    stop: 1,
    crew: "crew1",
    state: "accepted",
    shelter: { code: "050", name: "Shelter 050" },
    alternatives: [{ code: "051", name: "Shelter 051" }],
    tries: 1,
  });
  table.put({
    ...keys.freeBeds("050", NIGHT),
    type: "FreeBeds",
    code: "050",
    freeBeds: 1,
    tag: "LIVE",
  });
  table.put({ ...keys.user("caretaker1"), shelter: "050" });
  table.put({ ...keys.user("caretaker2"), shelter: "999" });

  const sent: { token: string; output: string }[] = [];
  let sfnError: string | null = null;
  const deps: Deps = {
    ddb: table as unknown as Deps["ddb"],
    sfn: {
      send: async (cmd: { input: { taskToken: string; output: string } }) => {
        if (sfnError) throw Object.assign(new Error(sfnError), { name: sfnError });
        sent.push({ token: cmd.input.taskToken, output: cmd.input.output });
        return {};
      },
    } as unknown as Deps["sfn"],
    table: "basera-test",
    now: () => clock,
  };
  const steps = { ddb: deps.ddb, now: () => clock };
  const wait = (kind: "atstop" | "confirm" | "approval" | "accept", timeout = 30) =>
    storeToken(
      steps,
      { table: "basera-test", night: NIGHT, runId: RUN, kind, timeout, van: 1, stop: 1, tries: 1 },
      `token-${kind}`,
    );
  return { table, deps, sent, wait, steps, failSfn: (name: string) => (sfnError = name) };
}

const as = (username: string, group: string, body: unknown): DecideEvent => ({
  rawPath: "/decisions",
  body: JSON.stringify(body),
  requestContext: {
    http: { method: "POST" },
    authorizer: { jwt: { claims: { username, "cognito:groups": [group] } } },
  },
});

describe("decision API", () => {
  it("spends a token once: the repeat gets 409", async () => {
    const { deps, sent, wait } = setup();
    const { key } = await wait("atstop");
    expect((await route(deps, as("crew1", "crew", { key, outcome: "picked_up" }))).statusCode).toBe(
      200,
    );
    expect((await route(deps, as("crew1", "crew", { key, outcome: "medical" }))).statusCode).toBe(
      409,
    );
    expect(sent).toHaveLength(1);
    expect(JSON.parse(sent[0]!.output)).toMatchObject({ outcome: "picked_up" });
  });

  it("answers 410 after the deadline and never wakes the workflow", async () => {
    const { deps, sent, wait } = setup();
    const { key } = await wait("atstop", 30);
    clock = new Date(clock.getTime() + 31_000);
    expect((await route(deps, as("crew1", "crew", { key, outcome: "picked_up" }))).statusCode).toBe(
      410,
    );
    expect(sent).toHaveLength(0);
  });

  it("answers 410 when Step Functions already timed the task out", async () => {
    const { deps, wait, failSfn } = setup();
    const { key } = await wait("atstop");
    failSfn("TaskTimedOut");
    expect((await route(deps, as("crew1", "crew", { key, outcome: "picked_up" }))).statusCode).toBe(
      410,
    );
  });

  it.each([
    ["another crew", "crew2", "crew"],
    ["an officer", "officer1", "officer"],
    ["a caretaker", "caretaker1", "caretaker"],
  ])("refuses %s at a stop", async (_, user, group) => {
    const { deps, wait } = setup();
    const { key } = await wait("atstop");
    expect((await route(deps, as(user, group, { key, outcome: "picked_up" }))).statusCode).toBe(
      403,
    );
  });

  it("lets only the van's own crew mark the drop at the shelter", async () => {
    const { deps, table, wait } = setup();
    const { key } = await wait("confirm");
    expect(
      (await route(deps, as("caretaker1", "caretaker", { key, outcome: "bed_given" }))).statusCode,
    ).toBe(403);
    expect((await route(deps, as("crew2", "crew", { key, outcome: "bed_given" }))).statusCode).toBe(
      403,
    );
    expect((await route(deps, as("crew1", "crew", { key, outcome: "bed_given" }))).statusCode).toBe(
      200,
    );
    expect((table.get(keys.stop(NIGHT, 1, 1))?.history as { step: string }[]).at(-1)?.step).toBe(
      "dropped at shelter",
    );
  });

  it("logs a full shelter without counting anyone sheltered", async () => {
    const { deps, table, wait } = setup();
    const { key } = await wait("confirm");
    await route(deps, as("crew1", "crew", { key, outcome: "not_arrived" }));
    expect(table.get(keys.stop(NIGHT, 1, 1))?.state).toBe("accepted");
    expect((table.get(keys.stop(NIGHT, 1, 1))?.history as { step: string }[]).at(-1)?.step).toBe(
      "shelter full",
    );
    expect(table.get(keys.freeBeds("050", NIGHT))?.freeBeds).toBe(1);
  });

  it("needs a reason for a refusal and keeps it on the stop", async () => {
    const { deps, table, wait } = setup();
    const { key } = await wait("atstop");
    expect((await route(deps, as("crew1", "crew", { key, outcome: "refused" }))).statusCode).toBe(
      400,
    );
    expect(
      (await route(deps, as("crew1", "crew", { key, outcome: "refused", reason: "family" })))
        .statusCode,
    ).toBe(200);
    expect(table.get(keys.stop(NIGHT, 1, 1))).toMatchObject({
      state: "refused",
      refusalReason: "family",
    });
  });

  it("logs Needs a doctor as a medical handoff, never sheltered", async () => {
    const { deps, table, wait } = setup();
    const { key } = await wait("atstop");
    await route(deps, as("crew1", "crew", { key, outcome: "medical" }));
    expect(table.get(keys.stop(NIGHT, 1, 1))?.state).toBe("medical");
    expect(table.get(keys.freeBeds("050", NIGHT))?.freeBeds).toBe(1);
  });

  it("takes one free bed per drop and never goes below zero", async () => {
    const { deps, table, wait, steps } = setup();
    const { key } = await wait("confirm");
    await route(deps, as("crew1", "crew", { key, outcome: "bed_given" }));
    expect(table.get(keys.freeBeds("050", NIGHT))?.freeBeds).toBe(0);
    expect(table.get(keys.stop(NIGHT, 1, 1))?.state).toBe("sheltered");

    const next = await storeToken(
      steps,
      {
        table: "basera-test",
        night: NIGHT,
        runId: RUN,
        kind: "confirm",
        timeout: 30,
        van: 1,
        stop: 1,
        tries: 2,
      },
      "token-2",
    );
    await route(deps, as("crew1", "crew", { key: next.key, outcome: "bed_given" }));
    expect(table.get(keys.freeBeds("050", NIGHT))?.freeBeds).toBe(0);
  });

  it("takes a bed for every person at the stop", async () => {
    const { deps, table, wait } = setup();
    table.put({ ...table.get(keys.stop(NIGHT, 1, 1))!, people: 3 });
    table.put({ ...table.get(keys.freeBeds("050", NIGHT))!, freeBeds: 10 });
    const { key } = await wait("confirm");
    await route(deps, as("crew1", "crew", { key, outcome: "bed_given" }));
    expect(table.get(keys.freeBeds("050", NIGHT))?.freeBeds).toBe(7);
  });

  it("stops at zero when more people get a bed than the record showed free", async () => {
    const { deps, table, wait } = setup();
    table.put({ ...table.get(keys.stop(NIGHT, 1, 1))!, people: 3 });
    table.put({ ...table.get(keys.freeBeds("050", NIGHT))!, freeBeds: 2 });
    const { key } = await wait("confirm");
    await route(deps, as("crew1", "crew", { key, outcome: "bed_given" }));
    expect(table.get(keys.freeBeds("050", NIGHT))?.freeBeds).toBe(0);
  });
});

describe("the deadline on a wait", () => {
  const base = {
    table: "basera-test",
    night: NIGHT,
    runId: RUN,
    kind: "confirm" as const,
    timeout: 30,
    van: 1,
    stop: 1,
    tries: 1,
  };

  it("is counted from when the workflow entered the wait, not from when the token is stored", async () => {
    const { steps } = setup();
    // The worker picked the task up 10 seconds after the workflow began waiting.
    const enteredAt = new Date(clock.getTime() - 10_000).toISOString();
    const { deadline } = await storeToken(steps, { ...base, enteredAt }, "token-late");
    expect(new Date(deadline).getTime()).toBeLessThan(clock.getTime() + 20_000);
  });

  it("ends before the workflow's own timeout, so an accepted answer always reaches it", async () => {
    const { deps, steps, sent } = setup();
    const { key } = await storeToken(
      steps,
      { ...base, enteredAt: clock.toISOString() },
      "token-edge",
    );
    // One second before the workflow times out is already too late here.
    clock = new Date(clock.getTime() + 29_000);
    const res = await route(deps, as("crew1", "crew", { key, outcome: "bed_given" }));
    expect(res.statusCode).toBe(410);
    expect(sent).toHaveLength(0);
  });
});

describe("workflow steps", () => {
  it("reroutes to the next shelter once, then escalates", async () => {
    const { table, steps } = setup();
    const base = { table: "basera-test", night: NIGHT, runId: RUN, van: 1, stop: 1 };
    const first = await record(steps, { ...base, event: "confirm_failed", tries: 1 });
    expect(first).toEqual({ escalated: false, tries: 2 });
    expect(table.get(keys.stop(NIGHT, 1, 1))?.shelter).toMatchObject({ code: "051" });
    const second = await record(steps, { ...base, event: "confirm_failed", tries: 2 });
    expect(second).toEqual({ escalated: true, tries: 3 });
    expect(table.get(keys.stop(NIGHT, 1, 1))?.state).toBe("escalated");
  });

  it("queues one revisit as its own stop", async () => {
    const { table, steps } = setup();
    const base = { table: "basera-test", night: NIGHT, runId: RUN, van: 1, stop: 1 };
    await record(steps, { ...base, event: "queue_revisit" });
    expect(table.get(keys.stop(NIGHT, 1, 1))?.state).toBe("revisit_queued");
    expect(table.get(keys.revisit(NIGHT, 1, 1))).toMatchObject({
      revisit: true,
      state: "accepted",
    });
    await expect(record(steps, { ...base, event: "queue_revisit" })).rejects.toThrow();
  });
});
