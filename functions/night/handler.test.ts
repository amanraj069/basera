import { FakeTable } from "../testing/fakeTable";
import { keys } from "../../shared/keys";
import { route, type Deps, type NightEvent } from "./handler";

const NOW = new Date("2026-12-17T17:00:00Z");
const NIGHT = "2026-12-17";

function setup() {
  const table = new FakeTable();
  table.put({ ...keys.nightRun(NIGHT), type: "NightRun", night: NIGHT, severity: "mild" });
  table.put({ ...keys.user("caretaker1"), type: "User", shelter: "210" });
  table.put({
    ...keys.shelter("210"),
    type: "Shelter",
    code: "210",
    name: "Mori Gate Terminal 2",
    capacity: 50,
    lat: 28.667,
    lng: 77.228,
  });
  table.put({
    ...keys.freeBeds("210", NIGHT),
    type: "FreeBeds",
    code: "210",
    date: NIGHT,
    freeBeds: 37,
    tag: "ESTIMATE",
  });
  const sent: unknown[] = [];
  const deps: Deps = {
    ddb: table as unknown as Deps["ddb"],
    sfn: {
      send: (cmd: { input: unknown }) => {
        sent.push(cmd.input);
        return Promise.resolve({
          executionArn: "arn:aws:states:ap-south-1:1:execution:basera-night:demo-1",
        });
      },
    } as unknown as Deps["sfn"],
    table: "basera-test",
    stateMachineArn: "arn:aws:states:ap-south-1:1:stateMachine:basera-night",
    now: () => NOW,
  };
  return { table, deps, sent };
}

const as = (
  user: string,
  group: string,
  method: string,
  path: string,
  body?: unknown,
): NightEvent => ({
  rawPath: path,
  body: body === undefined ? null : JSON.stringify(body),
  requestContext: {
    http: { method },
    authorizer: { jwt: { claims: { username: user, "cognito:groups": `[${group}]` } } },
  },
});

describe("night API", () => {
  it("needs a signed in user", async () => {
    const { deps } = setup();
    const res = await route(deps, {
      rawPath: "/night",
      requestContext: { http: { method: "GET" } },
    });
    expect(res.statusCode).toBe(401);
  });

  it.each([
    ["crew", "GET", "/night"],
    ["caretaker", "POST", "/night/start"],
    ["officer", "GET", "/crew/run"],
    ["crew", "GET", "/shelter/me"],
    ["officer", "POST", "/shelter/beds"],
  ])("refuses %s on %s %s", async (group, method, path) => {
    const { deps } = setup();
    const res = await route(deps, as(`${group}1`, group, method, path, {}));
    expect(res.statusCode).toBe(403);
  });

  it("never gives the officer an exact pin, and gives the landmark note", async () => {
    const { table, deps } = setup();
    table.put({
      ...keys.stop(NIGHT, 1, 1),
      type: "Stop",
      van: 1,
      stop: 1,
      people: 1,
      lat: 28.67,
      lng: 77.23,
      exactLat: 28.667621,
      note: "near the ISBT exit gate",
    });
    table.put({
      ...keys.report(NIGHT, "r1"),
      type: "Report",
      id: "r1",
      lat: 28.67,
      lng: 77.23,
      exactLat: 28.667621,
      exactLng: 77.227961,
      note: "near the ISBT exit gate",
      people: 1,
      tag: "SIMULATED",
    });
    const res = await route(deps, as("officer1", "officer", "GET", "/night"));
    expect(res.statusCode).toBe(200);
    expect(res.body).not.toContain("28.667621");
    // The owner let the officer read the note on 2026-12-20. The pin stays rounded.
    expect(res.body).toContain("near the ISBT exit gate");
    // The area is named after the nearest shelter to the rounded spot.
    expect(res.body).toContain('"area":"Mori Gate Terminal 2"');
    const body = JSON.parse(res.body);
    expect(body.reports).toEqual([
      {
        id: "r1",
        area: "Mori Gate Terminal 2",
        lat: 28.67,
        lng: 77.23,
        people: 1,
        tag: "SIMULATED",
        planned: false,
        at: null,
        hasNote: true,
        note: "near the ISBT exit gate",
        hasPhoto: false,
      },
    ]);
    expect(body.run).toBeNull();
    expect(body.shelters[0]).toMatchObject({ code: "210", freeBeds: 37, freeBedsTag: "ESTIMATE" });
  });

  it("opens a report's photo for the officer only, and only when there is one", async () => {
    const { deps, table } = setup();
    deps.signPhoto = async (key) => `https://signed.example/${key}`;
    table.put({
      ...keys.report(NIGHT, "abc12345"),
      type: "Report",
      id: "abc12345",
      lat: 28.67,
      lng: 77.23,
      people: 1,
      photoKey: `photos/${NIGHT}/abc12345.jpg`,
    });
    const path = "/night/reports/abc12345/photo";
    const ok = await route(deps, as("officer1", "officer", "GET", path));
    expect(JSON.parse(ok.body).url).toBe(`https://signed.example/photos/${NIGHT}/abc12345.jpg`);
    for (const [user, group] of [
      ["crew1", "crew"],
      ["caretaker1", "caretaker"],
    ] as const) {
      const res = await route(deps, as(user, group, "GET", path));
      expect(res.statusCode).toBe(403);
      expect(res.body).not.toContain("photos/");
    }
    const none = await route(
      deps,
      as("officer1", "officer", "GET", "/night/reports/00000000/photo"),
    );
    expect(none.statusCode).toBe(404);
  });

  it("starts one run at a time", async () => {
    const { deps, sent } = setup();
    const first = await route(
      deps,
      as("officer1", "officer", "POST", "/night/start", { demo: true, vans: 1 }),
    );
    expect(first.statusCode).toBe(202);
    expect(sent).toHaveLength(1);
    expect(JSON.parse((sent[0] as { input: string }).input)).toMatchObject({
      table: "basera-test",
      demo: true,
      vans: 1,
      night: NIGHT,
    });
    const second = await route(
      deps,
      as("officer1", "officer", "POST", "/night/start", { demo: true }),
    );
    expect(second.statusCode).toBe(409);
    expect(sent).toHaveLength(1);
  });

  it("cancels a run that is still planning, stops its workflow, and gives the night back", async () => {
    const { table, deps, sent } = setup();
    const start = () =>
      route(deps, as("officer1", "officer", "POST", "/night/start", { demo: true, vans: 1 }));
    const cancel = (who = "officer") =>
      route(deps, as(`${who}1`, who, "POST", "/night/cancel", {}));
    // Nothing is running yet.
    expect((await cancel()).statusCode).toBe(409);
    expect((await start()).statusCode).toBe(202);
    expect((await cancel("crew")).statusCode).toBe(403);
    expect((await cancel()).statusCode).toBe(200);
    expect(table.get(keys.nightRun(NIGHT))?.planState).toBe("closed");
    expect(sent[1]).toMatchObject({
      executionArn: `arn:aws:states:ap-south-1:1:execution:basera-night:demo-${NIGHT}-${NOW.getTime()}`,
    });
    // A second cancel finds nothing to stop, and a new run can start.
    expect((await cancel()).statusCode).toBe(409);
    expect((await start()).statusCode).toBe(202);
  });

  it("turns a plan down at approval: its stops and vans go and its reports are free again", async () => {
    const { table, deps } = setup();
    table.put({
      ...keys.nightRun(NIGHT),
      type: "NightRun",
      planState: "awaiting_approval",
      runId: "run-1",
      awaitKey: "k",
    });
    table.put({ ...keys.van(NIGHT, 1), type: "Van", runId: "run-1" });
    table.put({ ...keys.stop(NIGHT, 1, 1), type: "Stop", runId: "run-1", state: "planned" });
    table.put({ ...keys.stop(NIGHT, 2, 1), type: "Stop", runId: "older", state: "sheltered" });
    table.put({ ...keys.report(NIGHT, "r1"), type: "Report", id: "r1", plannedIn: "run-1" });
    table.put({ ...keys.report(NIGHT, "r0"), type: "Report", id: "r0", plannedIn: "older" });
    const res = await route(deps, as("officer1", "officer", "POST", "/night/cancel", {}));
    expect(res.statusCode).toBe(200);
    const meta = table.get(keys.nightRun(NIGHT));
    expect(meta?.planState).toBe("closed");
    expect(meta?.awaitKey).toBeUndefined();
    expect(table.get(keys.stop(NIGHT, 1, 1))).toBeUndefined();
    expect(table.get(keys.van(NIGHT, 1))).toBeUndefined();
    expect(table.get(keys.report(NIGHT, "r1"))?.plannedIn).toBeUndefined();
    // An earlier run's stop and report are left alone.
    expect(table.get(keys.stop(NIGHT, 2, 1))?.state).toBe("sheltered");
    expect(table.get(keys.report(NIGHT, "r0"))?.plannedIn).toBe("older");
  });

  it("does not cancel once the plan is approved", async () => {
    const { table, deps } = setup();
    table.put({ ...keys.nightRun(NIGHT), type: "NightRun", planState: "approved", runId: "run-1" });
    table.put({ ...keys.stop(NIGHT, 1, 1), type: "Stop", runId: "run-1", state: "planned" });
    const res = await route(deps, as("officer1", "officer", "POST", "/night/cancel", {}));
    expect(res.statusCode).toBe(409);
    expect(table.get(keys.nightRun(NIGHT))?.planState).toBe("approved");
    expect(table.get(keys.stop(NIGHT, 1, 1))).toBeDefined();
  });

  it("lets the officer delete a report and its photo, but not one in a running plan", async () => {
    const { table, deps } = setup();
    const removed: string[] = [];
    deps.deletePhoto = (key) => {
      removed.push(key);
      return Promise.resolve();
    };
    const id = "11111111-aaaa-4bbb-8ccc-222222222222";
    const busy = "33333333-aaaa-4bbb-8ccc-444444444444";
    table.put({ ...keys.report(NIGHT, id), type: "Report", id, photoKey: "photos/x.jpg" });
    table.put({ ...keys.report(NIGHT, busy), type: "Report", id: busy, plannedIn: "run-1" });
    table.put({ ...keys.nightRun(NIGHT), type: "NightRun", planState: "approved", runId: "run-1" });
    const del = (who: string, what: string) =>
      route(deps, as(`${who}1`, who, "POST", `/night/reports/${what}/delete`, {}));
    expect((await del("crew", id)).statusCode).toBe(403);
    expect((await del("officer", busy)).statusCode).toBe(409);
    expect(table.get(keys.report(NIGHT, busy))).toBeDefined();
    expect((await del("officer", id)).statusCode).toBe(200);
    expect(table.get(keys.report(NIGHT, id))).toBeUndefined();
    expect(removed).toEqual(["photos/x.jpg"]);
    expect((await del("officer", id)).statusCode).toBe(404);
  });

  it("starts one run when two officers tap start at the same moment", async () => {
    const { deps, sent } = setup();
    const start = () =>
      route(deps, as("officer1", "officer", "POST", "/night/start", { demo: true, vans: 1 }));
    const codes = (await Promise.all([start(), start()])).map((r) => r.statusCode).sort();
    expect(codes).toEqual([202, 409]);
    expect(sent).toHaveLength(1);
  });

  it("gives the night back when the workflow does not start", async () => {
    const { table, deps, sent } = setup();
    const working = deps.sfn;
    deps.sfn = {
      send: () => Promise.reject(new Error("throttled")),
    } as unknown as Deps["sfn"];
    const start = () =>
      route(deps, as("officer1", "officer", "POST", "/night/start", { demo: true, vans: 1 }));
    await expect(start()).rejects.toThrow("throttled");
    expect(table.get(keys.nightRun(NIGHT))?.planState).toBe("closed");
    deps.sfn = working;
    expect((await start()).statusCode).toBe(202);
    expect(sent).toHaveLength(1);
  });

  it("shows a backup crew the van that still waits for its accept", async () => {
    const { table, deps } = setup();
    table.put({ ...keys.nightRun(NIGHT), type: "NightRun", runId: "run-1", planState: "approved" });
    // Van 2 was this crew's own. Van 1 came over from the crew that never accepted.
    table.put({ ...keys.van(NIGHT, 1), type: "Van", van: 1, runId: "run-1", crew: "crew2" });
    table.put({ ...keys.van(NIGHT, 2), type: "Van", van: 2, runId: "run-1", crew: "crew2" });
    for (const van of [1, 2])
      table.put({
        ...keys.stop(NIGHT, van, 1),
        type: "Stop",
        runId: "run-1",
        van,
        stop: 1,
        state: van === 1 ? "sheltered" : "accepted",
      });
    const run = async () =>
      JSON.parse((await route(deps, as("crew2", "crew", "GET", "/crew/run"))).body);
    // Nothing waits for an accept, so the van with a stop still open shows.
    expect((await run()).van.van).toBe(2);
    table.put({ ...table.get(keys.van(NIGHT, 1))!, awaitKind: "accept", awaitKey: "k" });
    expect((await run()).van.van).toBe(1);
  });

  it("lets only a demo run choose its severity", async () => {
    const { deps } = setup();
    const res = await route(
      deps,
      as("officer1", "officer", "POST", "/night/start", { demo: false, severity: "severe" }),
    );
    expect(res.statusCode).toBe(400);
  });

  it("lets only a demo run plant a wrong count in the briefing", async () => {
    const { table, deps } = setup();
    const real = await route(
      deps,
      as("officer1", "officer", "POST", "/night/start", { demo: false, plantWrongCount: true }),
    );
    expect(real.statusCode).toBe(400);
    const demo = await route(
      deps,
      as("officer1", "officer", "POST", "/night/start", { demo: true, plantWrongCount: true }),
    );
    expect(demo.statusCode).toBe(202);
    expect(table.get(keys.nightRun(NIGHT))!.plantWrongCount).toBe(true);
  });

  it("stores the caretaker's free beds as LIVE with no name", async () => {
    const { table, deps } = setup();
    const res = await route(
      deps,
      as("caretaker1", "caretaker", "POST", "/shelter/beds", { freeBeds: 10 }),
    );
    expect(res.statusCode).toBe(200);
    const beds = table.get(keys.freeBeds("210", NIGHT))!;
    expect(beds).toMatchObject({ freeBeds: 10, setFreeBeds: 10, tag: "LIVE" });
    expect(JSON.stringify(beds)).not.toContain("caretaker1");
    const me = JSON.parse(
      (await route(deps, as("caretaker1", "caretaker", "GET", "/shelter/me"))).body,
    );
    expect(me.beds).toMatchObject({ freeBeds: 10, tag: "LIVE" });
    expect(me.shelter).toMatchObject({ code: "210", capacity: 50 });
  });

  it("refuses a free beds number out of range", async () => {
    const { deps } = setup();
    const res = await route(
      deps,
      as("caretaker1", "caretaker", "POST", "/shelter/beds", { freeBeds: -1 }),
    );
    expect(res.statusCode).toBe(400);
  });
});
