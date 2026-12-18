import { FakeTable } from "../testing/fakeTable";
import { keys } from "../../shared/keys";
import { buildReplay, getReplay, route, saveReplay, stateAfter, type Deps } from "./handler";

const NIGHT = "2026-12-17";
const RUN = "demo-severe-1";

function night() {
  const table = new FakeTable();
  table.put({
    ...keys.nightRun(NIGHT),
    type: "NightRun",
    night: NIGHT,
    runId: RUN,
    demo: true,
    severity: "mild",
    planSeverity: "severe",
    planSeverityTag: "SIMULATED",
    coldCheck: { minC: 9.6, source: "Open-Meteo", readAt: "2026-12-17T12:30:00Z" },
    outcome: {
      sheltered: 1,
      refused: 1,
      medical: 2,
      escalated: 0,
      revisits: 1,
      revisitsSheltered: 0,
      stops: 3,
      people: 4,
    },
    outcomeTag: "SIMULATED",
    awaitKey: "secret-token-key",
  });
  const stop = (sk: string, extra: Record<string, unknown>) =>
    table.put({
      PK: `NIGHT#${NIGHT}`,
      SK: sk,
      type: "Stop",
      runId: RUN,
      tag: "SIMULATED",
      crew: "crew1",
      zone: "Central",
      lat: 28.66762,
      lng: 77.22796,
      exactLat: 28.66762,
      note: "near the ISBT exit gate",
      reportIds: ["r1"],
      shelter: { code: "210", name: "Mori Gate Terminal 2", driveMinutes: 3 },
      ...extra,
    });
  stop("VAN#1#STOP#01", {
    van: 1,
    stop: 1,
    people: 1,
    state: "sheltered",
    history: [
      { at: "2026-12-17T16:30:01Z", step: "planned" },
      { at: "2026-12-17T16:30:10Z", step: "approved" },
      { at: "2026-12-17T16:30:20Z", step: "accepted" },
      { at: "2026-12-17T16:30:30Z", step: "picked up" },
      { at: "2026-12-17T16:30:40Z", step: "bed given" },
    ],
  });
  stop("VAN#1#STOP#02", {
    van: 1,
    stop: 2,
    people: 1,
    state: "revisit_queued",
    refusalReason: "theft_fear",
    history: [
      { at: "2026-12-17T16:30:01Z", step: "planned" },
      { at: "2026-12-17T16:30:50Z", step: "refused", refusalReason: "theft_fear" },
      { at: "2026-12-17T16:30:51Z", step: "revisit queued" },
    ],
  });
  stop("VAN#1#STOP#02#REVISIT", {
    van: 1,
    stop: 2,
    revisit: true,
    people: 1,
    state: "refused",
    refusalReason: "belongings",
    history: [
      { at: "2026-12-17T16:30:51Z", step: "revisit queued" },
      { at: "2026-12-17T16:31:55Z", step: "refused", refusalReason: "belongings" },
    ],
  });
  stop("VAN#1#STOP#03", {
    van: 1,
    stop: 3,
    people: 2,
    state: "medical",
    history: [
      { at: "2026-12-17T16:30:01Z", step: "planned" },
      { at: "2026-12-17T16:31:00Z", step: "medical handoff" },
    ],
  });
  stop("VAN#1#STOP#09", {
    van: 1,
    stop: 9,
    people: 5,
    state: "planned",
    runId: "older-run",
    history: [],
  });
  table.put({
    ...keys.hotspot(NIGHT, "Central", "belongings"),
    type: "Hotspot",
    zone: "Central",
    reason: "belongings",
    refusals: 1,
    people: 1,
    tag: "SIMULATED",
  });
  table.put({
    ...keys.hotspot(NIGHT, "Central", "theft_fear"),
    type: "Hotspot",
    zone: "Central",
    reason: "theft_fear",
    refusals: 2,
    people: 3,
    tag: "SIMULATED",
  });
  table.put({
    ...keys.shelter("210"),
    type: "Shelter",
    code: "210",
    name: "Mori Gate Terminal 2",
    lat: 28.667,
    lng: 77.228,
    phone: "9999999999",
  });
  return table;
}

class FakeS3 {
  objects = new Map<string, { body: string; at: Date }>();
  send(cmd: { constructor: { name: string }; input: Record<string, unknown> }) {
    const i = cmd.input;
    switch (cmd.constructor.name) {
      case "PutObjectCommand":
        this.objects.set(i.Key as string, { body: i.Body as string, at: new Date() });
        return Promise.resolve({});
      case "ListObjectsV2Command":
        return Promise.resolve({
          Contents: [...this.objects.entries()]
            .filter(([k]) => k.startsWith(i.Prefix as string))
            .map(([Key, o]) => ({ Key, LastModified: o.at })),
        });
      case "GetObjectCommand": {
        const o = this.objects.get(i.Key as string)!;
        return Promise.resolve({ Body: { transformToString: async () => o.body } });
      }
      default:
        throw new Error(cmd.constructor.name);
    }
  }
}

const depsFor = (table: FakeTable, s3 = new FakeS3()): Deps => ({
  ddb: table as unknown as Deps["ddb"],
  s3: s3 as unknown as Deps["s3"],
  table: "basera-test",
  bucket: "raw",
});

describe("replay", () => {
  it("maps each step to the state it leaves the stop in", () => {
    expect(stateAfter("bed given", false)).toBe("sheltered");
    expect(stateAfter("medical handoff", false)).toBe("medical");
    expect(stateAfter("revisit queued", false)).toBe("revisit_queued");
    expect(stateAfter("revisit queued", true)).toBe("accepted");
  });

  it("shows every step with its time and tag, including revisits and medical handoffs", async () => {
    const r = (await getReplay(depsFor(night()), NIGHT))!;
    expect(r.tag).toBe("SIMULATED");
    expect(r.stops).toHaveLength(4);
    expect(r.events.every((e) => e.at && e.tag === "SIMULATED")).toBe(true);
    const steps = r.events.map(
      (e) => `${e.van}.${e.stop}${e.revisit ? "r" : ""} ${e.step}${e.reason ? ` ${e.reason}` : ""}`,
    );
    expect(steps).toEqual(
      expect.arrayContaining([
        "1.1 bed given",
        "1.2 refused theft_fear",
        "1.2 revisit queued",
        "1.2r revisit queued",
        "1.2r refused belongings",
        "1.3 medical handoff",
      ]),
    );
    expect(r.events.map((e) => e.at)).toEqual([...r.events.map((e) => e.at)].sort());
  });

  it("lists refusal hotspots by area and reason, most refusals first", async () => {
    const r = (await getReplay(depsFor(night()), NIGHT))!;
    expect(r.hotspots.map((h) => `${h.zone} ${h.reason} ${h.refusals}`)).toEqual([
      "Central theft_fear 2",
      "Central belongings 1",
    ]);
  });

  it("keeps exact pins, notes, crews, tokens and phone numbers out", async () => {
    const res = await route(depsFor(night()), { rawPath: `/replay/${NIGHT}` });
    expect(res.statusCode).toBe(200);
    for (const secret of ["28.66762", "ISBT", "crew1", "secret-token-key", "r1", "9999999999"]) {
      expect(res.body).not.toContain(secret);
    }
    const r = JSON.parse(res.body);
    expect(r.stops[0]).toMatchObject({ lat: 28.67, lng: 77.23 });
  });

  it("saves the closed night to S3 and serves the saved copy", async () => {
    const table = night();
    const s3 = new FakeS3();
    const deps = depsFor(table, s3);
    const saved = await saveReplay(deps, NIGHT, new Date("2026-12-17T22:35:00Z"));
    expect(saved!.key).toBe(`replays/${NIGHT}/${RUN}.json`);
    // The items expire, the saved replay stays.
    table.items.clear();
    const r = (await getReplay(deps, NIGHT))!;
    expect(r.savedAt).toBe("2026-12-17T22:35:00.000Z");
    expect(r.events.length).toBeGreaterThan(0);
    const list = JSON.parse((await route(deps, { rawPath: "/replays" })).body);
    expect(list.replays).toEqual([
      expect.objectContaining({ night: NIGHT, runId: RUN, tag: "SIMULATED" }),
    ]);
  });

  it("answers 404 for a night with no run and 400 for a bad run id", async () => {
    const deps = depsFor(new FakeTable());
    expect((await route(deps, { rawPath: "/replay/2026-12-01" })).statusCode).toBe(404);
    expect(
      (await route(deps, { rawPath: `/replay/${NIGHT}`, queryStringParameters: { run: "../x" } }))
        .statusCode,
    ).toBe(400);
  });

  it("returns nothing for a night without a run", () => {
    expect(buildReplay([{ SK: "META" }], [])).toBeNull();
  });
});
