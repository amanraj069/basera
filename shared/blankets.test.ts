import { honours, type Bundle } from "./blankets";

const b = (over: Partial<Bundle>): Bundle => ({
  point: "cp",
  id: "x",
  item: "blanket",
  size: 5,
  status: "AVAILABLE",
  ...over,
});

describe("honours board", () => {
  it("counts only delivered bundles for a carrier", () => {
    const out = honours([
      b({ status: "DELIVERED", volunteer: "volunteer1", size: 5 }),
      b({ status: "DELIVERED", volunteer: "volunteer1", size: 8 }),
      b({ status: "PICKED_UP", volunteer: "volunteer1", size: 10 }),
      b({ status: "CLAIMED", volunteer: "volunteer2", size: 10 }),
      b({ status: "MISSING", volunteer: "volunteer2", size: 10 }),
    ]);
    expect(out.carriers).toEqual([{ id: "volunteer1", bundles: 2, items: 13 }]);
  });

  it("ranks by items, then bundles, then id", () => {
    const out = honours([
      b({ status: "DELIVERED", volunteer: "volunteer2", size: 6 }),
      b({ status: "DELIVERED", volunteer: "volunteer1", size: 3 }),
      b({ status: "DELIVERED", volunteer: "volunteer1", size: 3 }),
      b({ status: "DELIVERED", volunteer: "volunteer3", size: 12 }),
    ]);
    expect(out.carriers.map((c) => c.id)).toEqual(["volunteer3", "volunteer1", "volunteer2"]);
  });

  it("counts a gift by its collection point and leaves seeded stock out", () => {
    const out = honours([
      b({ point: "kg", tag: "LIVE", size: 2 }),
      b({ point: "kg", tag: "LIVE", size: 3, status: "DELIVERED", volunteer: "volunteer1" }),
      b({ point: "cp", tag: "LIVE", size: 4 }),
      b({ point: "cp", tag: "SIMULATED", size: 9 }),
      b({ point: "cp", tag: "LIVE", size: 7, status: "MISSING" }),
    ]);
    expect(out.gifts).toEqual([
      { id: "kg", bundles: 2, items: 5 },
      { id: "cp", bundles: 1, items: 4 },
    ]);
  });
});
