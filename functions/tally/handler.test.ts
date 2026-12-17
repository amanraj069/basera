import { tallyNight, type StopRow } from "./handler";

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
