import { DEMO_USERS, makePassword } from "./seed-users";

describe("demo users", () => {
  it("has seven users across the night roles and the volunteers", () => {
    expect(DEMO_USERS).toHaveLength(7);
    expect(new Set(DEMO_USERS.map((u) => u.group))).toEqual(
      new Set(["officer", "crew", "caretaker", "volunteer"]),
    );
  });

  it("makes passwords that meet the pool policy", () => {
    for (let i = 0; i < 200; i++) {
      const p = makePassword();
      expect(p).toHaveLength(24);
      expect(p).toMatch(/[A-Z]/);
      expect(p).toMatch(/[a-z]/);
      expect(p).toMatch(/\d/);
      expect(p).toMatch(/[^A-Za-z0-9]/);
    }
  });

  it("does not repeat passwords", () => {
    expect(makePassword()).not.toBe(makePassword());
  });
});
