import { FakeTable } from "../testing/fakeTable";
import { keys } from "../../shared/keys";
import { boardTotals, type Bundle, type Need } from "../../shared/blankets";
import { board, route, type BlanketEvent } from "./handler";
import {
  claim,
  deliver,
  getBundle,
  getNeed,
  getRun,
  give,
  listBundles,
  pickup,
  Refused,
  releaseExpired,
  setAsk,
  tracked,
  type Deps,
} from "./store";

const NIGHT = "2026-12-18";
const MORI = { code: "210", name: "Mori Gate Terminal - 2", lat: 28.667, lng: 77.224 };
const SARAI = { code: "300", name: "Sarai Kale Khan", lat: 28.589, lng: 77.257 };
let clock: Date;
let ids = 0;

// Drive time grows with distance, so Mori Gate is nearest to the point.
const drive: Deps["drive"] = async (o, ds) =>
  ds.map((d) => Math.round((Math.abs(d.lat - o.lat) + Math.abs(d.lng - o.lng)) * 60000));

function setup(asks: { mori?: number; sarai?: number } = { mori: 30, sarai: 30 }) {
  clock = new Date("2026-12-18T17:00:00Z");
  ids = 0;
  const table = new FakeTable();
  const deps: Deps = {
    ddb: table as unknown as Deps["ddb"],
    table: "t",
    now: () => clock,
    drive,
    holdMs: 30 * 60 * 1000,
    newId: () => `${++ids}-claim-code`,
  };
  table.put({
    ...keys.point("kg"),
    id: "kg",
    name: "Kashmere Gate",
    landmark: "near the bus terminal",
    lat: 28.6675,
    lng: 77.2285,
    tag: "SIMULATED",
  });
  for (const [id, size] of [
    ["b1", 10],
    ["b2", 10],
    ["b3", 20],
  ] as const) {
    table.put({
      ...keys.bundle("kg", id),
      point: "kg",
      id,
      item: "blanket",
      size,
      status: "AVAILABLE",
    });
  }
  const need = (s: typeof MORI, asked: number) =>
    table.put({
      ...keys.need(NIGHT, s.code, "blanket"),
      ...s,
      item: "blanket",
      asked,
      received: 0,
      incoming: 0,
      room: asked,
      tag: "LIVE",
    });
  if (asks.mori !== undefined) need(MORI, asks.mori);
  if (asks.sarai !== undefined) need(SARAI, asks.sarai);
  return { table, deps };
}

const reason = (p: Promise<unknown>) =>
  p.then(
    () => "ok",
    (e) => (e instanceof Refused ? e.reason : Promise.reject(e)),
  );

describe("claiming a bundle", () => {
  it("lets exactly one of two volunteers win the same bundle", async () => {
    const { deps } = setup();
    const results = await Promise.all([
      reason(claim(deps, NIGHT, "volunteer1", "kg", "b1")),
      reason(claim(deps, NIGHT, "volunteer2", "kg", "b1")),
    ]);
    expect(results.sort()).toEqual(["claimed", "ok"]);
    const b = (await getBundle(deps, "kg", "b1"))!;
    expect(b.status).toBe("CLAIMED");
    // The loser holds nothing and the shelter's room moved once.
    const winner = b.volunteer!;
    const loser = winner === "volunteer1" ? "volunteer2" : "volunteer1";
    expect(await getRun(deps, loser)).toBeUndefined();
    expect((await getNeed(deps, NIGHT, "210", "blanket"))!.incoming).toBe(10);
  });

  it("tries again when the database cancels a claim for a clash, not a failed check", async () => {
    const { deps, table } = setup();
    let clashes = 2;
    const flaky = {
      send: (command: { constructor: { name: string } }) => {
        if (command.constructor.name === "TransactWriteCommand" && clashes-- > 0) {
          return Promise.reject(
            Object.assign(new Error("clash"), {
              name: "TransactionCanceledException",
              CancellationReasons: [{ Code: "TransactionConflict" }, { Code: "None" }],
            }),
          );
        }
        return (table as unknown as Deps["ddb"]).send(command as never);
      },
    } as unknown as Deps["ddb"];
    await claim({ ...deps, ddb: flaky }, NIGHT, "volunteer1", "kg", "b1");
    expect((await getBundle(deps, "kg", "b1"))!.status).toBe("CLAIMED");
  });

  it("sends the bundle to the nearest shelter with room", async () => {
    const { deps } = setup();
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    expect((await getBundle(deps, "kg", "b1"))!.drop).toBe("210");
  });

  it("skips a shelter that has no room for the whole bundle", async () => {
    const { deps } = setup({ mori: 5, sarai: 30 });
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    expect((await getBundle(deps, "kg", "b1"))!.drop).toBe("300");
  });

  it("refuses when no shelter needs the bundle", async () => {
    const { deps } = setup({ mori: 5 });
    expect(await reason(claim(deps, NIGHT, "volunteer1", "kg", "b1"))).toBe("no_need");
    expect((await getBundle(deps, "kg", "b1"))!.status).toBe("AVAILABLE");
  });

  it("lets a volunteer hold one bundle at a time", async () => {
    const { deps } = setup();
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    expect(await reason(claim(deps, NIGHT, "volunteer1", "kg", "b2"))).toBe("busy");
  });

  it("never lets a shelter end above its ask", async () => {
    const { deps } = setup({ mori: 20 });
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    await claim(deps, NIGHT, "volunteer2", "kg", "b2");
    expect(await reason(claim(deps, NIGHT, "volunteer3", "kg", "b3"))).toBe("no_need");
    const need = (await getNeed(deps, NIGHT, "210", "blanket"))!;
    expect(need.received + need.incoming).toBeLessThanOrEqual(need.asked);
  });
});

describe("a claim that runs out", () => {
  it("opens the bundle again and frees the shelter's room", async () => {
    const { deps } = setup();
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    clock = new Date(clock.getTime() + 31 * 60 * 1000);
    expect(await releaseExpired(deps, NIGHT)).toBe(1);
    expect((await getBundle(deps, "kg", "b1"))!.status).toBe("AVAILABLE");
    const need = (await getNeed(deps, NIGHT, "210", "blanket"))!;
    expect([need.incoming, need.room]).toEqual([0, 30]);
    expect(await getRun(deps, "volunteer1")).toBeUndefined();
    // Someone else can take it now.
    expect(await reason(claim(deps, NIGHT, "volunteer2", "kg", "b1"))).toBe("ok");
  });

  it("does not release a bundle that was picked up in time", async () => {
    const { deps } = setup();
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    await pickup(deps, NIGHT, "volunteer1");
    clock = new Date(clock.getTime() + 31 * 60 * 1000);
    expect(await releaseExpired(deps, NIGHT)).toBe(0);
    expect((await getBundle(deps, "kg", "b1"))!.status).toBe("PICKED_UP");
  });
});

describe("a bundle still out when the date changes", () => {
  const NEXT = "2026-12-19";

  it("releases an expired claim against the ask of the night it was claimed on", async () => {
    const { deps } = setup();
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    clock = new Date(clock.getTime() + 31 * 60 * 1000);
    // The board is first opened on the next night, where no ask exists yet.
    expect(await releaseExpired(deps, NEXT)).toBe(1);
    expect((await getBundle(deps, "kg", "b1"))!.status).toBe("AVAILABLE");
    const need = (await getNeed(deps, NIGHT, "210", "blanket"))!;
    expect([need.incoming, need.room]).toEqual([0, 30]);
    expect(await getRun(deps, "volunteer1")).toBeUndefined();
  });

  it("counts a late drop on the ask it was claimed for", async () => {
    const { deps } = setup();
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    await pickup(deps, NIGHT, "volunteer1");
    await deliver(deps, NEXT, "volunteer1");
    const need = (await getNeed(deps, NIGHT, "210", "blanket"))!;
    expect([need.received, need.incoming, need.room]).toEqual([10, 0, 20]);
    expect(await getNeed(deps, NEXT, "210", "blanket")).toBeUndefined();
  });
});

describe("the drop", () => {
  it("raises received by the bundle size and ends the run", async () => {
    const { deps } = setup();
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    await pickup(deps, NIGHT, "volunteer1");
    await deliver(deps, NIGHT, "volunteer1");
    const need = (await getNeed(deps, NIGHT, "210", "blanket"))!;
    expect([need.received, need.incoming, need.room]).toEqual([10, 0, 20]);
    expect((await getBundle(deps, "kg", "b1"))!.status).toBe("DELIVERED");
    expect(await getRun(deps, "volunteer1")).toBeUndefined();
    expect(await reason(deliver(deps, NIGHT, "volunteer1"))).toBe("not_yours");
  });

  it("cannot be done before pickup", async () => {
    const { deps } = setup();
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    expect(await reason(deliver(deps, NIGHT, "volunteer1"))).toBe("not_yours");
  });
});

describe("an ask that drops while bundles are on the way", () => {
  it("moves the newest bundle to the next shelter with room", async () => {
    const { deps } = setup();
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    clock = new Date(clock.getTime() + 60 * 1000);
    await claim(deps, NIGHT, "volunteer2", "kg", "b2");
    await pickup(deps, NIGHT, "volunteer2");

    const moved = await setAsk(deps, NIGHT, MORI, "blanket", 10);
    expect(moved).toEqual([{ bundle: "b2", to: "300" }]);
    const b2 = (await getBundle(deps, "kg", "b2"))!;
    expect([b2.drop, b2.dropChanged, b2.status]).toEqual(["300", true, "PICKED_UP"]);
    expect((await getBundle(deps, "kg", "b1"))!.drop).toBe("210");
    const mori = (await getNeed(deps, NIGHT, "210", "blanket"))!;
    const sarai = (await getNeed(deps, NIGHT, "300", "blanket"))!;
    expect([mori.asked, mori.incoming, mori.room]).toEqual([10, 10, 0]);
    expect([sarai.incoming, sarai.room]).toEqual([10, 20]);
    // The moved bundle still lands, at the new shelter.
    await deliver(deps, NIGHT, "volunteer2");
    expect((await getNeed(deps, NIGHT, "300", "blanket"))!.received).toBe(10);
  });

  it("opens a claimed bundle again when nobody else needs it", async () => {
    const { deps } = setup({ mori: 30 });
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    await setAsk(deps, NIGHT, MORI, "blanket", 0);
    expect((await getBundle(deps, "kg", "b1"))!.status).toBe("AVAILABLE");
    expect(await getRun(deps, "volunteer1")).toBeUndefined();
  });

  it("sends a picked up bundle back to its point when nobody else needs it", async () => {
    const { deps } = setup({ mori: 30 });
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    await pickup(deps, NIGHT, "volunteer1");
    await setAsk(deps, NIGHT, MORI, "blanket", 0);
    expect((await getBundle(deps, "kg", "b1"))!.status).toBe("RETURNING");
    expect((await getNeed(deps, NIGHT, "210", "blanket"))!.incoming).toBe(0);
  });
});

describe("the count at pickup", () => {
  it("shrinks the bundle when fewer are there and frees the difference", async () => {
    const { deps } = setup();
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    await pickup(deps, NIGHT, "volunteer1", 6);
    expect((await getBundle(deps, "kg", "b1"))!.size).toBe(6);
    const need = (await getNeed(deps, NIGHT, "210", "blanket"))!;
    expect([need.incoming, need.room]).toEqual([6, 24]);
    await deliver(deps, NIGHT, "volunteer1");
    expect((await getNeed(deps, NIGHT, "210", "blanket"))!.received).toBe(6);
  });

  it("marks the bundle missing when none are there and takes it off the board", async () => {
    const { deps } = setup();
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    await pickup(deps, NIGHT, "volunteer1", 0);
    expect((await getBundle(deps, "kg", "b1"))!.status).toBe("MISSING");
    expect((await getNeed(deps, NIGHT, "210", "blanket"))!.incoming).toBe(0);
    expect(await getRun(deps, "volunteer1")).toBeUndefined();
    const out = await board(deps, NIGHT);
    expect(out.totals.waiting).toBe(30);
    expect(out.points[0]!.bundles!.map((b) => b.id)).toEqual(["b2", "b3"]);
  });

  it("keeps the stock at each point off the public board", async () => {
    const { deps } = setup();
    const open = await board(deps, NIGHT, false);
    expect(open.points.length).toBeGreaterThan(0);
    expect(open.points.every((p) => !("bundles" in p))).toBe(true);
    expect(open.totals.waiting).toBeGreaterThan(0);
  });

  it("lists a carrier on the honours board without the account id", async () => {
    const { deps } = setup();
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    await pickup(deps, NIGHT, "volunteer1");
    await deliver(deps, NIGHT, "volunteer1");
    const out = await board(deps, NIGHT, false);
    expect(out.honours.carriers).toEqual([
      { number: 1, name: { en: "Asha", hi: "आशा" }, bundles: 1, items: 10 },
    ]);
    expect(JSON.stringify(out.honours)).not.toContain("volunteer1");
  });

  it("never grows a bundle past what was listed", async () => {
    const { deps } = setup();
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    await pickup(deps, NIGHT, "volunteer1", 50);
    expect((await getBundle(deps, "kg", "b1"))!.size).toBe(10);
  });
});

describe("a donor leaving a bundle", () => {
  it("adds it to the board as LIVE and lets the donor follow it to the shelter", async () => {
    const { deps } = setup();
    const { track, id } = await give(deps, "kg", "blanket", 5);
    const out = await board(deps, NIGHT);
    expect(out.totals.waiting).toBe(45);
    expect(out.points[0]!.bundles!.find((b) => b.id === id)!.tag).toBe("LIVE");
    expect(JSON.stringify(out)).not.toContain(track);

    expect((await tracked(deps, track))!.status).toBe("AVAILABLE");
    await claim(deps, NIGHT, "volunteer1", "kg", id);
    await pickup(deps, NIGHT, "volunteer1");
    await deliver(deps, NIGHT, "volunteer1");
    const end = (await tracked(deps, track))!;
    expect([end.status, end.dropName, end.size]).toEqual(["DELIVERED", MORI.name, 5]);
    expect(await tracked(deps, "nope")).toBeNull();
  });
});

describe("sending the same thing twice", () => {
  const post = (path: string, user: string, body: unknown) =>
    route(deps0!, {
      rawPath: path,
      body: JSON.stringify(body),
      requestContext: {
        http: { method: "POST" },
        authorizer: { jwt: { claims: { username: user, "cognito:groups": ["volunteer"] } } },
      },
    });
  let deps0: Deps | undefined;

  it("counts a claim, a pickup and a drop once however often they are sent", async () => {
    const { deps } = setup();
    deps0 = deps;
    const claimBody = { point: "kg", bundle: "b1" };
    for (const [path, body] of [
      ["/blankets/claim", claimBody],
      ["/blankets/claim", claimBody],
      ["/blankets/pickup", {}],
      ["/blankets/pickup", {}],
      ["/blankets/deliver", {}],
      ["/blankets/deliver", {}],
    ] as const) {
      expect((await post(path, "volunteer1", body)).statusCode).toBe(200);
    }
    const need = (await getNeed(deps, NIGHT, "210", "blanket"))!;
    expect([need.received, need.incoming, need.room]).toEqual([10, 0, 20]);
    expect((await board(deps, NIGHT)).totals).toEqual({ waiting: 30, onTheWay: 0, delivered: 10 });
  });

  it("still refuses a second, different bundle", async () => {
    const { deps } = setup();
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    expect(await reason(claim(deps, NIGHT, "volunteer1", "kg", "b2"))).toBe("busy");
    expect((await getNeed(deps, NIGHT, "210", "blanket"))!.incoming).toBe(10);
  });

  it("makes one bundle from a gift sent twice with the same key", async () => {
    const { deps } = setup();
    const key = "3f2b8c1e-aaaa-4bbb-8ccc-1234567890ab";
    const [a, b] = await Promise.all([
      give(deps, "kg", "blanket", 4, key),
      give(deps, "kg", "blanket", 4, key),
    ]);
    const c = await give(deps, "kg", "blanket", 4, key);
    expect(new Set([a.track, b.track, c.track]).size).toBe(1);
    expect((await board(deps, NIGHT)).totals.waiting).toBe(44);
    // A different key is a different gift.
    await give(deps, "kg", "blanket", 4, "another-key-0123456789");
    expect((await board(deps, NIGHT)).totals.waiting).toBe(48);
  });
});

describe("the board", () => {
  it("has totals equal to the sum of the bundles and never names a volunteer", async () => {
    const { deps } = setup();
    await claim(deps, NIGHT, "volunteer1", "kg", "b1");
    await pickup(deps, NIGHT, "volunteer1");
    await deliver(deps, NIGHT, "volunteer1");
    await claim(deps, NIGHT, "volunteer2", "kg", "b2");
    clock = new Date("2026-12-18T17:05:00Z");
    const out = await board(deps, NIGHT);
    expect(out.totals).toEqual({ waiting: 20, onTheWay: 10, delivered: 10 });
    expect(out.totals).toEqual(boardTotals((await listBundles(deps)) as Bundle[], NIGHT));
    expect(JSON.stringify(out)).not.toContain("volunteer");
    expect(out.points[0]!.tag).toBe("SIMULATED");
    const mori = out.needs.find((n) => n.code === "210")!;
    expect([mori.received, mori.onTheWay]).toEqual([10, 10]);
  });

  it("counts blankets handed out by crews from refused stops", async () => {
    const { deps, table } = setup();
    table.put({ ...keys.nightRun(NIGHT), type: "NightRun", runId: "r1" });
    table.put({
      ...keys.stop(NIGHT, 1, 1),
      type: "Stop",
      runId: "r1",
      state: "refused",
      people: 2,
    });
    table.put({
      ...keys.stop(NIGHT, 1, 2),
      type: "Stop",
      runId: "r1",
      state: "sheltered",
      people: 3,
    });
    expect((await board(deps, NIGHT)).handedOut).toEqual({ blankets: 2, tag: "LIVE" });
  });
});

describe("the API", () => {
  const event = (
    method: string,
    path: string,
    who?: { user: string; group: string },
    body?: unknown,
  ): BlanketEvent => ({
    rawPath: path,
    body: body === undefined ? null : JSON.stringify(body),
    requestContext: {
      http: { method },
      authorizer: who
        ? { jwt: { claims: { username: who.user, "cognito:groups": [who.group] } } }
        : undefined,
    },
  });
  const v1 = { user: "volunteer1", group: "volunteer" };
  const v2 = { user: "volunteer2", group: "volunteer" };

  it("serves the board signed out and guards the rest by role", async () => {
    const { deps } = setup();
    clock = new Date("2026-12-18T17:00:00Z");
    expect((await route(deps, event("GET", "/blankets"))).statusCode).toBe(200);
    expect((await route(deps, event("GET", "/blankets/run"))).statusCode).toBe(401);
    const crew = { user: "crew1", group: "crew" };
    expect((await route(deps, event("POST", "/blankets/claim", crew, {}))).statusCode).toBe(403);
    expect((await route(deps, event("POST", "/blankets/ask", v1, {}))).statusCode).toBe(403);
  });

  it("answers the second claim on a bundle with 409 claimed", async () => {
    const { deps } = setup();
    const body = { point: "kg", bundle: "b1" };
    const first = await route(deps, event("POST", "/blankets/claim", v1, body));
    const second = await route(deps, event("POST", "/blankets/claim", v2, body));
    expect(first.statusCode).toBe(200);
    expect(JSON.parse(first.body).mine.dropName).toBe(MORI.name);
    expect([second.statusCode, JSON.parse(second.body).error]).toEqual([409, "claimed"]);
  });

  it("takes a donor's bundle signed out and gives back a private code", async () => {
    const { deps } = setup();
    const give = (b: unknown) => route(deps, event("POST", "/blankets/give", undefined, b));
    const res = await give({ point: "kg", item: "jacket", size: 3 });
    expect(res.statusCode).toBe(201);
    const { code } = JSON.parse(res.body) as { code: string };
    const seen = await route(deps, {
      ...event("GET", "/blankets/given"),
      queryStringParameters: { code },
    });
    expect(JSON.parse(seen.body)).toMatchObject({ item: "jacket", size: 3, status: "AVAILABLE" });
    expect((await give({ point: "kg", item: "jacket", size: 500 })).statusCode).toBe(400);
    expect((await give({ point: "nowhere", item: "jacket", size: 3 })).statusCode).toBe(404);
  });

  it("lets a caretaker set an ask for their own shelter", async () => {
    const { deps, table } = setup({});
    table.put({ ...keys.user("caretaker1"), shelter: "210" });
    table.put({ ...keys.shelter("210"), ...MORI });
    const ct = { user: "caretaker1", group: "caretaker" };
    const res = await route(
      deps,
      event("POST", "/blankets/ask", ct, { item: "blanket", asked: 25 }),
    );
    expect(res.statusCode).toBe(200);
    const need = (await getNeed(deps, NIGHT, "210", "blanket")) as Need;
    expect([need.asked, need.room]).toEqual([25, 25]);
    const bad = await route(
      deps,
      event("POST", "/blankets/ask", ct, { item: "blanket", asked: 999 }),
    );
    expect(bad.statusCode).toBe(400);
  });
});
