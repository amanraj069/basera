import { coldRule } from "../../shared/coldRule";
import { addDays, buildNormals, istDate, nightItem, normalFor, tonightMin } from "./handler";

const hours = (start: string, values: number[]) => {
  const time = values.map((_, i) => {
    const d = new Date(`${start}:00Z`);
    d.setUTCHours(d.getUTCHours() + i);
    return d.toISOString().slice(0, 16);
  });
  return { time, temperature_2m: values };
};

describe("tonightMin", () => {
  it("takes the lowest reading from 18:00 to 09:00 next day", () => {
    // 00:00 on the 17th through 23:00 on the 18th.
    const values = Array.from(
      { length: 48 },
      (_, i) => 20 - (i === 30 ? 12 : 0) - (i === 40 ? 15 : 0),
    );
    // Hour 30 is 06:00 on the 18th and inside the window. Hour 40 is 16:00 and outside.
    expect(tonightMin(hours("2026-12-17T00:00", values), "2026-12-17")).toBe(8);
  });

  it("refuses a forecast with too few hours", () => {
    expect(() => tonightMin(hours("2026-12-17T18:00", [9, 8, 7]), "2026-12-17")).toThrow();
  });
});

describe("normals", () => {
  const time: string[] = [];
  const mins: number[] = [];
  for (let y = 2001; y <= 2003; y++) {
    for (let d = 0; d < 365; d++) {
      const date = new Date(Date.UTC(y, 0, 1 + d)).toISOString().slice(0, 10);
      time.push(date);
      // Every 17 Dec is 6, other days 10.
      mins.push(date.endsWith("12-17") ? 6 : 10);
    }
  }
  const normals = buildNormals({ time, temperature_2m_min: mins });

  it("averages a 7 day window across years", () => {
    // One cold day in seven: (6 + 6 * 10) / 7 = 9.43
    expect(normalFor(normals, "2026-12-17")).toBe(9.4);
    expect(normalFor(normals, "2026-06-01")).toBe(10);
  });

  it("wraps the window around the new year", () => {
    expect(normalFor(normals, "2026-01-01")).toBe(10);
  });
});

describe("nightItem", () => {
  it("opens the night at every severity and tags the reading LIVE", () => {
    const mild = nightItem("2026-12-17", 9.6, 8, coldRule({ minC: 9.6, normalC: 8 }), "t");
    expect(mild).toMatchObject({ severity: "mild", open: true, revisits: false });
    expect(mild.coldCheck.tag).toBe("LIVE");

    const severe = nightItem("2026-12-17", 1.5, 7, coldRule({ minC: 1.5, normalC: 7 }), "t");
    expect(severe).toMatchObject({ severity: "severe", open: true, revisits: true });
  });
});

describe("dates", () => {
  it("adds days across a month end", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("uses the India date", () => {
    expect(istDate(new Date("2026-12-17T12:30:00Z"))).toBe("2026-12-17");
  });
});
