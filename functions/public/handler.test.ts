import { FakeTable } from "../testing/fakeTable";
import { keys } from "../../shared/keys";
import { checkReport, reportItem, route, type Deps, type HttpEvent } from "./handler";

// 23:30 IST on 17 Dec.
const NOW = new Date("2026-12-17T18:00:00Z");
const NIGHT = "2026-12-17";

function shelter(
  code: string,
  lat: number,
  lng: number,
  freeBeds: number | null,
  tag = "ESTIMATE",
) {
  return [
    {
      ...keys.shelter(code),
      type: "Shelter",
      code,
      name: `Shelter ${code}`,
      shelterType: "Men",
      zone: "Central",
      lat,
      lng,
      locationTag: "REAL",
      capacity: 50,
    },
    {
      ...keys.freeBeds(code, NIGHT),
      type: "FreeBeds",
      code,
      date: NIGHT,
      freeBeds,
      basedOn: "2026-12-16",
      tag,
    },
  ];
}

function setup() {
  const table = new FakeTable();
  // Distances from Kashmere Gate grow with the code number.
  [
    ...shelter("001", 28.67, 77.23, 10),
    ...shelter("002", 28.65, 77.22, 0),
    ...shelter("003", 28.64, 77.21, 7, "LIVE"),
    ...shelter("004", 28.6, 77.2, null),
    ...shelter("005", 28.55, 77.2, 3),
  ].forEach((i) => table.put(i));
  table.put({
    ...keys.nightRun(NIGHT),
    type: "NightRun",
    severity: "cold",
    coldCheck: { station: "Safdarjung", minC: 5.8, normalC: 9, tag: "LIVE" },
  });

  const routeCalls: number[] = [];
  const deps: Deps = {
    ddb: table as unknown as Deps["ddb"],
    routes: {
      send: async (cmd: { input: { Destinations: unknown[] } }) => {
        routeCalls.push(cmd.input.Destinations.length);
        return {
          RouteMatrix: [
            cmd.input.Destinations.map((_, i) => ({
              Duration: 600 + i * 300,
              Distance: 3000 + i * 1000,
            })),
          ],
        };
      },
    } as unknown as Deps["routes"],
    table: "basera-test",
    now: () => NOW,
  };
  return { table, deps, routeCalls };
}

const event = (method: string, path: string, body?: unknown, ip = "203.0.113.5"): HttpEvent => ({
  rawPath: path,
  body: body === undefined ? null : JSON.stringify(body),
  requestContext: { http: { method, sourceIp: ip } },
});

// A 1 pixel JPEG.
const TINY_JPEG =
  "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==";

const report = {
  lat: 28.661234,
  lng: 77.229876,
  people: 2,
  note: "under the flyover pillar near gate 2",
};

describe("checkReport", () => {
  it("accepts a pin, a count and a short note", () => {
    expect(checkReport(report)).toMatchObject({ ok: true });
  });

  it.each([
    ["a note over 80 characters", { ...report, note: "x".repeat(81) }, "invalid"],
    ["no people", { ...report, people: 0 }, "invalid"],
    ["more than 10 people", { ...report, people: 11 }, "invalid"],
    ["a pin outside Delhi", { ...report, lat: 19.07, lng: 72.88 }, "outside"],
    ["a phone number in the note", { ...report, note: "call 98765 43210" }, "contact"],
    ["a phone number split by dashes", { ...report, note: "98765-43210" }, "contact"],
    ["a phone number split by dots", { ...report, note: "9.8.7.6.5.4.3.2.1.0" }, "contact"],
    ["a phone number in Devanagari digits", { ...report, note: "९८७६५४३२१०" }, "contact"],
    ["an email in the note", { ...report, note: "mail a@b.in" }, "contact"],
  ])("refuses %s", (_, input, error) => {
    expect(checkReport(input)).toEqual({ ok: false, error });
  });
});

describe("reportItem", () => {
  it("keeps the exact pin apart, rounds the public one and expires in 48 hours", () => {
    const item = reportItem({ ...report }, NOW, "r1");
    expect(item).toMatchObject({
      PK: `NIGHT#${NIGHT}`,
      SK: "REPORT#r1",
      exactLat: 28.661234,
      exactLng: 77.229876,
      lat: 28.66,
      lng: 77.23,
      note: report.note,
    });
    expect(item.ttl - Math.floor(NOW.getTime() / 1000)).toBe(48 * 3600);
  });

  it("files a 02:00 report under the night that began the evening before", () => {
    const item = reportItem({ ...report }, new Date("2026-12-17T20:30:00Z"), "r2");
    expect(item.night).toBe(NIGHT);
  });
});

describe("public API", () => {
  it("never returns more than 2 decimals or the landmark note", async () => {
    const { deps } = setup();
    const posted = await route(deps, event("POST", "/reports", report));
    expect(posted.statusCode).toBe(201);
    await route(deps, event("POST", "/reports", { ...report, lat: 28.6049876, lng: 77.2011111 }));

    const res = await route(deps, event("GET", "/tonight"));
    const body = JSON.parse(res.body);
    expect(body.reportsTonight).toMatchObject({ reports: 2, people: 4, tag: "LIVE" });

    const decimals = (n: number) => (String(n).split(".")[1] ?? "").length;
    for (const p of body.reportsTonight.points) {
      expect(decimals(p.lat)).toBeLessThanOrEqual(2);
      expect(decimals(p.lng)).toBeLessThanOrEqual(2);
      expect(Object.keys(p).sort()).toEqual(["lat", "lng", "people", "tag"]);
    }
    // Nothing exact anywhere in the response.
    for (const leak of ["28.661234", "77.229876", "28.6049876", "flyover", "exact"]) {
      expect(res.body).not.toContain(leak);
    }
  });

  it("lists shelters with free beds by drive time and tags every number", async () => {
    const { deps } = setup();
    const body = JSON.parse((await route(deps, event("GET", "/tonight"))).body);
    expect(body.shelters.map((s: { code: string }) => s.code)).toEqual(["001", "003", "005"]);
    expect(body.shelters[0]).toMatchObject({
      driveMinutes: 10,
      driveTag: "ESTIMATE",
      freeBedsTag: "ESTIMATE",
    });
    expect(body.shelters[1]).toMatchObject({ freeBeds: 7, freeBedsTag: "LIVE" });
    expect(body.freeBedsNear).toEqual({ total: 20, tag: "ESTIMATE", shelters: 3 });
    expect(body.coldCheck).toMatchObject({ severity: "cold", minC: 5.8, tag: "LIVE" });
  });

  it("asks for drive times once a night", async () => {
    const { deps, routeCalls } = setup();
    await route(deps, event("GET", "/tonight"));
    await route(deps, event("GET", "/tonight"));
    expect(routeCalls).toEqual([3]);
  });

  it("answers with an empty list when no shelter has free beds", async () => {
    const { deps, table } = setup();
    for (const i of table.all()) if (i.type === "FreeBeds") table.put({ ...i, freeBeds: 0 });
    const body = JSON.parse((await route(deps, event("GET", "/tonight"))).body);
    expect(body.shelters).toEqual([]);
    expect(body.freeBedsNear.total).toBeNull();
  });

  it("saves a report's photo through the face check and never shows it publicly", async () => {
    const { deps, table } = setup();
    const seen: string[] = [];
    deps.photos = {
      faces: async () => [],
      bucket: "raw",
      s3: {
        send: async (cmd: { input: { Key: string } }) => {
          seen.push(cmd.input.Key);
          return {};
        },
      } as unknown as NonNullable<Deps["photos"]>["s3"],
    };
    const res = await route(deps, event("POST", "/reports", { ...report, photo: TINY_JPEG }));
    expect(res.statusCode).toBe(201);
    const { id, photo } = JSON.parse(res.body);
    expect(photo).toBe("kept");
    expect(seen).toEqual([`photos/${NIGHT}/${id}.jpg`]);
    const tonightBody = (await route(deps, event("GET", "/tonight"))).body;
    expect(tonightBody).not.toContain("photo");
    expect(JSON.stringify(table.all())).not.toContain(TINY_JPEG);
  });

  it("files the report without the photo when the faces cannot be checked", async () => {
    const { deps, table } = setup();
    const saved: unknown[] = [];
    deps.photos = {
      faces: async () => {
        throw new Error("down");
      },
      bucket: "raw",
      s3: { send: async (c: unknown) => saved.push(c) } as unknown as NonNullable<
        Deps["photos"]
      >["s3"],
    };
    const quiet = jest.spyOn(console, "error").mockImplementation(() => {});
    const res = await route(deps, event("POST", "/reports", { ...report, photo: TINY_JPEG }));
    quiet.mockRestore();
    expect(res.statusCode).toBe(201);
    expect(JSON.parse(res.body).photo).toBe("dropped");
    expect(saved).toHaveLength(0);
    expect(JSON.stringify(table.all())).not.toContain("photoKey");
  });

  it("refuses a photo that is not a picture", async () => {
    const { deps } = setup();
    deps.photos = { faces: async () => [], bucket: "raw", s3: { send: async () => ({}) } as never };
    const res = await route(deps, event("POST", "/reports", { ...report, photo: "aGVsbG8=" }));
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).error).toBe("photo");
  });

  it("limits each address to 5 reports an hour without storing the address", async () => {
    const { deps, table } = setup();
    const codes: number[] = [];
    for (let i = 0; i < 6; i++)
      codes.push((await route(deps, event("POST", "/reports", report))).statusCode);
    expect(codes).toEqual([201, 201, 201, 201, 201, 429]);
    expect((await route(deps, event("POST", "/reports", report, "198.51.100.7"))).statusCode).toBe(
      201,
    );
    expect(JSON.stringify(table.all())).not.toContain("203.0.113.5");
  });

  it("refuses an origin that is not one of ours, even an object property name", async () => {
    const { deps } = setup();
    const res = await route(deps, {
      ...event("GET", "/tonight"),
      queryStringParameters: { origin: "constructor" },
    });
    expect(res.statusCode).toBe(400);
  });

  it("refuses bad input with a reason", async () => {
    const { deps } = setup();
    const res = await route(deps, event("POST", "/reports", { ...report, note: "ph 9876543210" }));
    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body)).toEqual({ error: "contact" });
    expect((await route(deps, event("POST", "/reports", "{"))).statusCode).toBe(400);
  });
});
