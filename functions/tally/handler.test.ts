import { FakeTable } from "../testing/fakeTable";
import { keys } from "../../shared/keys";
import { tally, tallyNight, type StopRow, type TallyDeps } from "./handler";

const row = (
  van: number,
  stop: number,
  state: StopRow["state"],
  extra: Partial<StopRow> = {},
): StopRow => ({
  PK: "NIGHT#2026-12-17",
  SK: `VAN#${van}#STOP#0${stop}${extra.revisit ? "#REVISIT" : ""}`,
  van,
  stop,
  people: 1,
  zone: "Central",
  state,
  revisit: false,
  ...extra,
});

describe("tally", () => {
  it("counts people by outcome and never counts a medical handoff as sheltered", () => {
    const { outcome } = tallyNight([
      row(1, 1, "sheltered", { people: 2 }),
      row(1, 2, "medical", { people: 3 }),
      row(2, 1, "refused", { refusalReason: "family" }),
    ]);
    expect(outcome).toMatchObject({
      sheltered: 2,
      medical: 3,
      refused: 1,
      escalated: 0,
      people: 6,
    });
  });

  it("escalates anything still open", () => {
    const { outcome, toEscalate } = tallyNight([row(1, 1, "picked_up"), row(1, 2, "accepted")]);
    expect(outcome.escalated).toBe(2);
    expect(toEscalate).toHaveLength(2);
  });

  it("takes a revisit's outcome and still counts the first refusal in the hotspots", () => {
    const { outcome, hotspots } = tallyNight([
      row(2, 1, "revisit_queued", { refusalReason: "theft_fear" }),
      row(2, 1, "sheltered", { revisit: true }),
    ]);
    expect(outcome).toMatchObject({
      sheltered: 1,
      refused: 0,
      revisits: 1,
      revisitsSheltered: 1,
      stops: 1,
    });
    expect(hotspots).toEqual([{ zone: "Central", reason: "theft_fear", refusals: 1, people: 1 }]);
  });

  it("sorts hotspots by refusals, highest first", () => {
    const { hotspots } = tallyNight([
      row(1, 1, "refused", { refusalReason: "hygiene", zone: "South" }),
      row(1, 2, "refused", { refusalReason: "family", zone: "North" }),
      row(1, 3, "refused", { refusalReason: "family", zone: "North" }),
    ]);
    expect(hotspots.map((h) => `${h.zone} ${h.reason} ${h.refusals}`)).toEqual([
      "North family 2",
      "South hygiene 1",
    ]);
  });
});

describe("tally of one run", () => {
  const NIGHT = "2026-12-17";
  function setup() {
    const table = new FakeTable();
    table.put({ ...keys.nightRun(NIGHT), type: "NightRun", runId: "new" });
    const stop = (sk: string, runId: string, state: string) =>
      table.put({
        PK: `NIGHT#${NIGHT}`,
        SK: sk,
        type: "Stop",
        runId,
        van: 1,
        stop: 1,
        people: 1,
        zone: "Central",
        state,
        revisit: false,
        tag: "SIMULATED",
      });
    stop("VAN#1#STOP#01", "new", "accepted");
    stop("VAN#2#STOP#01", "old", "accepted");
    const deps: TallyDeps = {
      ddb: table as unknown as TallyDeps["ddb"],
      sfn: {
        send: () => Promise.reject(new Error("no sfn in this test")),
      } as unknown as TallyDeps["sfn"],
      now: () => new Date("2026-12-17T17:00:00Z"),
    };
    return { table, deps };
  }

  it("never escalates another run's open stops", async () => {
    const { table, deps } = setup();
    const out = await tally(deps, { table: "basera-test", night: NIGHT, runId: "new" });
    expect(out.outcome.escalated).toBe(1);
    expect(table.get({ PK: `NIGHT#${NIGHT}`, SK: "VAN#1#STOP#01" })!.state).toBe("escalated");
    expect(table.get({ PK: `NIGHT#${NIGHT}`, SK: "VAN#2#STOP#01" })!.state).toBe("accepted");
    expect(table.get(keys.nightRun(NIGHT))!.planState).toBe("closed");
  });

  it("lets a stale run close its own stops without touching the night's outcome", async () => {
    const { table, deps } = setup();
    const out = await tally(deps, { table: "basera-test", night: NIGHT, runId: "old" });
    expect(out.stale).toBe(true);
    expect(table.get({ PK: `NIGHT#${NIGHT}`, SK: "VAN#2#STOP#01" })!.state).toBe("escalated");
    expect(table.get({ PK: `NIGHT#${NIGHT}`, SK: "VAN#1#STOP#01" })!.state).toBe("accepted");
    expect(table.get(keys.nightRun(NIGHT))!.outcome).toBeUndefined();
  });

  it("closes the night's current run when no run is named", async () => {
    const { table, deps } = setup();
    await tally(deps, { table: "basera-test", night: NIGHT });
    expect(table.get({ PK: `NIGHT#${NIGHT}`, SK: "VAN#2#STOP#01" })!.state).toBe("accepted");
    expect(table.get(keys.nightRun(NIGHT))!.outcome).toMatchObject({ escalated: 1 });
  });
});
