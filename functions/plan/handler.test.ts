import { assignVans, clusterReports, planNight, takesReports, type ShelterIn } from "./handler";

const shelter = (
  code: string,
  lat: number,
  lng: number,
  freeBeds: number | null,
  purpose = "General",
): ShelterIn => ({
  code,
  name: `Shelter ${code}`,
  zone: code.startsWith("N") ? "North" : "South",
  purpose,
  lat,
  lng,
  freeBeds,
  freeBedsTag: "ESTIMATE",
});

const SHELTERS = [
  shelter("N1", 28.7, 77.2, 2),
  shelter("N2", 28.71, 77.21, 10),
  shelter("NW", 28.7, 77.2, 50, "Women"),
  shelter("S1", 28.5, 77.25, 5),
  shelter("S2", 28.51, 77.26, 0),
];

// Drive seconds grow with straight line distance, so nearest is quickest.
const drive = async (o: { lat: number; lng: number }, ds: { lat: number; lng: number }[]) =>
  ds.map((d) => Math.round((Math.abs(o.lat - d.lat) + Math.abs(o.lng - d.lng)) * 100_000));

const VANS = [
  { van: 1, crew: "crew1" },
  { van: 2, crew: "crew2" },
];

describe("BuildPlan", () => {
  it("joins reports within 300 m into one stop", () => {
    const stops = clusterReports([
      { id: "a", lat: 28.7, lng: 77.2, people: 1 },
      { id: "b", lat: 28.701, lng: 77.2, people: 2 },
      { id: "c", lat: 28.72, lng: 77.2, people: 1 },
    ]);
    expect(stops.map((s) => s.map((r) => r.id))).toEqual([["a", "b"], ["c"]]);
  });

  it("sends each stop to the quickest General shelter with enough free beds", async () => {
    const plan = await planNight({
      reports: [
        { id: "north", lat: 28.7001, lng: 77.2001, people: 3 },
        { id: "south", lat: 28.5001, lng: 77.2501, people: 1 },
      ],
      shelters: SHELTERS,
      vans: VANS,
      drive,
    });
    const byReport = Object.fromEntries(plan.map((s) => [s.reportIds[0]!, s] as const));
    // N1 is closest but has only 2 beds. NW is a Women shelter.
    expect(byReport.north!.shelter?.code).toBe("N2");
    expect(byReport.south!.shelter?.code).toBe("S1");
    // S2 has no beds and is never an alternative.
    expect(byReport.south!.alternatives.map((a) => a.code)).not.toContain("S2");
    expect(byReport.north!.zone).toBe("North");
  });

  it("does not hand the same beds to two stops", async () => {
    const plan = await planNight({
      reports: [
        { id: "x", lat: 28.5, lng: 77.2499, people: 4 },
        { id: "y", lat: 28.5, lng: 77.2551, people: 3 },
      ],
      shelters: SHELTERS,
      vans: VANS,
      drive,
    });
    const codes = plan.map((s) => s.shelter?.code ?? null).sort();
    expect(codes.filter((c) => c === "S1")).toHaveLength(1);
  });

  it("leaves a stop without a shelter when no beds fit, instead of guessing", async () => {
    const plan = await planNight({
      reports: [{ id: "big", lat: 28.5, lng: 77.25, people: 10 }],
      shelters: [shelter("S1", 28.5, 77.25, 5)],
      vans: VANS,
      drive,
    });
    expect(plan[0]!.shelter).toBeNull();
  });

  it("splits stops west to east between vans and orders each van by distance", () => {
    const stop = (id: string, lat: number, lng: number) => ({ id, centre: { lat, lng } });
    const vans = assignVans(
      [
        stop("e1", 28.6, 77.3),
        stop("w1", 28.7, 77.1),
        stop("w2", 28.6, 77.12),
        stop("e2", 28.7, 77.31),
      ],
      VANS,
    );
    expect(vans.map((v) => v.stops.map((s) => s.id))).toEqual([
      ["w1", "w2"],
      ["e2", "e1"],
    ]);
  });

  it("only uses General shelters for reports", () => {
    expect(takesReports({ purpose: "General" })).toBe(true);
    expect(takesReports({ purpose: "Women" })).toBe(false);
  });
});
