import { readFileSync } from "node:fs";
import { join } from "node:path";
import { FakeTable } from "../testing/fakeTable";
import { keys } from "../../shared/keys";
import {
  buildItems,
  insideDelhi,
  istDate,
  searchName,
  writeEstimate,
  zoneOf,
  type Deps,
} from "./handler";
import { parseDetailPage } from "./parse";

const page = (nsid: number) =>
  parseDetailPage(
    readFileSync(join(__dirname, "fixtures", `ns-${nsid}.html`), "utf8"),
    "2026-12-17",
  );

describe("buildItems", () => {
  const p = page(10);
  const location = { lat: p.lat!, lng: p.lng!, source: "board" as const };
  const { shelter, nights, freeBeds } = buildItems(p, 10, location, "2026-12-17", "2026-12-17");

  it("writes the shelter as REAL with its zone index", () => {
    expect(shelter).toMatchObject({
      PK: "SHELTER#010",
      SK: "META",
      GSI1PK: `ZONE#${zoneOf(p)}`,
      GSI1SK: "SHELTER#010",
      capacity: 300,
      tag: "REAL",
      locationSource: "board",
      locationTag: "REAL",
    });
  });

  it("writes all 30 nights tagged REAL, marking unreported ones", () => {
    expect(nights).toHaveLength(30);
    expect(nights.every((n) => n.tag === "REAL")).toBe(true);
    expect(nights.filter((n) => n.reported)).toHaveLength(19);
    const gap = nights.find((n) => n.date === "2026-12-05")!;
    expect(gap).toMatchObject({ SK: "NIGHT#2026-12-05", night: null, reported: false });
  });

  it("writes tonight's free beds as an ESTIMATE", () => {
    expect(freeBeds).toMatchObject({
      SK: "BEDS#2026-12-17",
      freeBeds: 205,
      basedOn: "2026-12-16",
      tag: "ESTIMATE",
    });
  });

  it("marks a Places location as approximate", () => {
    const placed = buildItems(
      p,
      10,
      { lat: 28.6, lng: 77.2, source: "places" },
      "2026-12-17",
      "2026-12-17",
    );
    expect(placed.shelter.locationTag).toBe("ESTIMATE");
  });

  it("keeps a shelter with no location and no estimate", () => {
    const empty = buildItems(page(58), 58, null, "2026-12-17", "2026-12-17");
    expect(empty.shelter.lat).toBeNull();
    expect(empty.freeBeds.freeBeds).toBeNull();
  });
});

describe("helpers", () => {
  it("cleans names before place search", () => {
    const p = { ...page(50), name: "Delhi Gate (GF)-Handicapped, (FF & SF)-Children" };
    expect(searchName(p)).toBe("Delhi Gate Handicapped, Children, Shahdara, Delhi");
  });

  it("checks Delhi bounds as lng, lat", () => {
    expect(insideDelhi([77.23, 28.61])).toBe(true);
    expect(insideDelhi([72.87, 19.07])).toBe(false);
  });

  it("uses the India date", () => {
    expect(istDate(new Date("2026-12-16T19:00:00Z"))).toBe("2026-12-17");
  });
});

describe("tonight's free beds", () => {
  const NIGHT = "2026-12-17";
  const estimate = { ...keys.freeBeds("010", NIGHT), freeBeds: 40, tag: "ESTIMATE" };
  const setup = () => {
    const table = new FakeTable();
    return { table, deps: { ddb: table as unknown as Deps["ddb"], table: "t" } };
  };

  it("writes the estimate, and writes it again on a second harvest", async () => {
    const { table, deps } = setup();
    expect(await writeEstimate(deps, estimate)).toBe(true);
    expect(await writeEstimate(deps, { ...estimate, freeBeds: 38 })).toBe(true);
    expect(table.get(keys.freeBeds("010", NIGHT))?.freeBeds).toBe(38);
  });

  it("never replaces a number the caretaker set", async () => {
    const { table, deps } = setup();
    table.put({ ...keys.freeBeds("010", NIGHT), freeBeds: 3, tag: "LIVE" });
    expect(await writeEstimate(deps, estimate)).toBe(false);
    expect(table.get(keys.freeBeds("010", NIGHT))).toMatchObject({ freeBeds: 3, tag: "LIVE" });
  });
});
