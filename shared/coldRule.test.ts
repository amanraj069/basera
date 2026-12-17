import { coldRule, revisitsOn } from "./coldRule";

describe("IMD cold rule", () => {
  it("10°C with a normal minimum is mild", () => {
    expect(coldRule({ minC: 10, normalC: 9 }).severity).toBe("mild");
  });

  it("10°C and 4.5 below normal is cold", () => {
    expect(coldRule({ minC: 10, normalC: 14.5 }).severity).toBe("cold");
  });

  it("4°C is cold by the absolute test", () => {
    expect(coldRule({ minC: 4, normalC: null })).toEqual({
      severity: "cold",
      departure: null,
      basis: "absolute",
    });
  });

  it("2°C is severe by the absolute test", () => {
    expect(coldRule({ minC: 2, normalC: 7 }).severity).toBe("severe");
  });

  it("minus 4.5 below normal at 10°C or less is cold", () => {
    expect(coldRule({ minC: 5.5, normalC: 10 })).toEqual({
      severity: "cold",
      departure: -4.5,
      basis: "departure",
    });
  });

  it("minus 4.4 below normal is still mild", () => {
    expect(coldRule({ minC: 5.6, normalC: 10 }).severity).toBe("mild");
  });

  it("minus 6.4 below normal is cold, not severe", () => {
    expect(coldRule({ minC: 5, normalC: 11.4 })).toEqual({
      severity: "cold",
      departure: -6.4,
      basis: "departure",
    });
  });

  it("minus 6.5 below normal is severe", () => {
    expect(coldRule({ minC: 5, normalC: 11.5 })).toEqual({
      severity: "severe",
      departure: -6.5,
      basis: "departure",
    });
  });

  it("ignores departure when the minimum is above 10°C", () => {
    expect(coldRule({ minC: 10.5, normalC: 20 }).severity).toBe("mild");
  });

  it("queues revisits only on severe nights", () => {
    expect(revisitsOn("severe")).toBe(true);
    expect(revisitsOn("cold")).toBe(false);
    expect(revisitsOn("mild")).toBe(false);
  });
});
