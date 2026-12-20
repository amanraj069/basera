import { FakeTable } from "../testing/fakeTable";
import { keys } from "../../shared/keys";
import { groupsOf, route, type Deps, type PinEvent } from "./handler";

const NOW = new Date("2026-12-17T18:00:00Z");
const NIGHT = "2026-12-17";

function setup() {
  const table = new FakeTable();
  table.put({ ...keys.stop(NIGHT, 1, 1), type: "Stop", crew: "crew1", reportIds: ["r1"] });
  table.put({ ...keys.stop(NIGHT, 2, 1), type: "Stop", crew: "crew2", reportIds: [] });
  table.put({
    ...keys.report(NIGHT, "r1"),
    type: "Report",
    id: "r1",
    exactLat: 28.661234,
    exactLng: 77.229876,
    lat: 28.66,
    lng: 77.23,
    note: "under the flyover pillar near gate 2",
    people: 2,
  });
  const deps: Deps = { ddb: table as unknown as Deps["ddb"], table: "basera-test", now: () => NOW };
  return deps;
}

const asUser = (username: string | null, groups: string, path = "/stops/1/1/pin"): PinEvent => ({
  rawPath: path,
  requestContext: {
    http: { method: "GET" },
    authorizer: username ? { jwt: { claims: { username, "cognito:groups": groups } } } : undefined,
  },
});

describe("pin API", () => {
  it("gives the assigned crew the exact pin and the note", async () => {
    const res = await route(setup(), asUser("crew1", "[crew]"));
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).pins).toEqual([
      {
        id: "r1",
        lat: 28.661234,
        lng: 77.229876,
        note: "under the flyover pillar near gate 2",
        people: 2,
        tag: "LIVE",
        photoUrl: null,
      },
    ]);
  });

  it("gives the assigned crew a link to the photo, and nobody else", async () => {
    const deps = setup();
    const table = deps.ddb as unknown as FakeTable;
    table.put({
      ...keys.report(NIGHT, "r1"),
      type: "Report",
      id: "r1",
      exactLat: 28.661234,
      exactLng: 77.229876,
      people: 2,
      photoKey: "photos/2026-12-17/r1.jpg",
    });
    deps.sign = async (key) => `https://signed.example/${key}`;
    const mine = await route(deps, asUser("crew1", "[crew]"));
    expect(JSON.parse(mine.body).pins[0].photoUrl).toBe(
      "https://signed.example/photos/2026-12-17/r1.jpg",
    );
    for (const other of [asUser("crew2", "[crew]"), asUser("officer1", "[officer]")]) {
      const res = await route(deps, other);
      expect(res.statusCode).toBe(403);
      expect(res.body).not.toContain("photos/");
    }
  });

  it("keeps a simulated report tagged SIMULATED", async () => {
    const deps = setup();
    const table = deps.ddb as unknown as FakeTable;
    table.put({ ...keys.stop(NIGHT, 1, 2), type: "Stop", crew: "crew1", reportIds: ["r2"] });
    table.put({
      ...keys.report(NIGHT, "r2"),
      type: "Report",
      id: "r2",
      exactLat: 28.65,
      exactLng: 77.23,
      note: null,
      people: 1,
      tag: "SIMULATED",
    });
    const res = await route(deps, asUser("crew1", "[crew]", "/stops/1/2/pin"));
    expect(JSON.parse(res.body).pins[0].tag).toBe("SIMULATED");
  });

  it.each([
    ["another crew", "crew2", "[crew]"],
    ["an officer", "officer1", "[officer]"],
    ["a caretaker", "caretaker1", "[caretaker]"],
  ])("refuses %s", async (_, user, groups) => {
    const res = await route(setup(), asUser(user, groups));
    expect(res.statusCode).toBe(403);
    expect(res.body).not.toContain("28.661234");
    expect(res.body).not.toContain("flyover");
  });

  it("refuses a stop that does not exist the same way", async () => {
    const res = await route(setup(), asUser("crew1", "[crew]", "/stops/9/9/pin"));
    expect(res.statusCode).toBe(403);
  });

  it("asks for sign in without a token", async () => {
    expect((await route(setup(), asUser(null, ""))).statusCode).toBe(401);
  });

  it("reads groups in both shapes API Gateway sends", () => {
    expect(groupsOf({ "cognito:groups": ["crew", "officer"] })).toEqual(["crew", "officer"]);
    expect(groupsOf({ "cognito:groups": "[crew officer]" })).toEqual(["crew", "officer"]);
    expect(groupsOf({})).toEqual([]);
  });
});
