import { readFileSync } from "node:fs";
import { join } from "node:path";
import { estimateFreeBeds, parseDetailPage } from "./parse";

// Real pages saved on 17 Dec 2026, contacts already removed.
const page = (nsid: number) => readFileSync(join(__dirname, "fixtures", `ns-${nsid}.html`), "utf8");
const SAVED_ON = "2026-12-17";

describe("parseDetailPage", () => {
  const full = parseDetailPage(page(50), SAVED_ON);

  it("reads the shelter facts", () => {
    expect(full).toMatchObject({
      code: "050",
      name: "Kasturba Nagar Shahdara Near Cremation Ground",
      status: "Active",
      capacity: 110,
      type: "RCC BUILDING",
      cluster: "Cluster-10",
      district: "Shahdara",
    });
  });

  it("fixes swapped coordinate labels", () => {
    expect(full.lat).toBeCloseTo(28.6708578, 6);
    expect(full.lng).toBeCloseTo(77.300312, 6);
  });

  it("reads 30 dated nights, oldest first", () => {
    expect(full.nights).toHaveLength(30);
    expect(full.nights[0]).toEqual({ date: "2026-11-17", day: 15, night: 27 });
    expect(full.nights[29]!.date).toBe("2026-12-16");
    expect(full.nights.every((n) => n.night !== null)).toBe(true);
  });

  it("keeps unreported nights as null, not zero", () => {
    const partial = parseDetailPage(page(10), SAVED_ON);
    const reported = partial.nights.filter((n) => n.night !== null);
    expect(reported).toHaveLength(19);
    expect(partial.nights.find((n) => n.date === "2026-12-05")!.night).toBeNull();
    expect(partial.nights.find((n) => n.date === "2026-12-13")!.night).toBe(100);
  });

  it("handles a shelter with no reports at all", () => {
    const empty = parseDetailPage(page(58), SAVED_ON);
    expect(empty.capacity).toBe(20);
    expect(empty.nights).toHaveLength(30);
    expect(empty.nights.every((n) => n.night === null)).toBe(true);
  });

  it("puts November labels in the right year across a new year", () => {
    const jan = parseDetailPage(page(50), "2027-01-05");
    expect(jan.nights[0]!.date).toBe("2026-11-17");
  });
});

describe("estimateFreeBeds", () => {
  it("is capacity minus last night", () => {
    const p = parseDetailPage(page(10), SAVED_ON);
    expect(estimateFreeBeds(p.capacity, p.nights, SAVED_ON)).toEqual({
      freeBeds: 205,
      basedOn: "2026-12-16",
    });
  });

  it("gives no estimate when nothing was reported", () => {
    const p = parseDetailPage(page(58), SAVED_ON);
    expect(estimateFreeBeds(p.capacity, p.nights, SAVED_ON)).toBeNull();
  });

  it("gives no estimate when the latest report is too old", () => {
    const p = parseDetailPage(page(10), SAVED_ON);
    const old = p.nights.filter((n) => n.date <= "2026-12-01");
    expect(estimateFreeBeds(p.capacity, old, SAVED_ON)).toBeNull();
  });

  it("never goes below zero", () => {
    expect(estimateFreeBeds(10, [{ date: "2026-12-16", day: null, night: 14 }], SAVED_ON)).toEqual({
      freeBeds: 0,
      basedOn: "2026-12-16",
    });
  });
});
