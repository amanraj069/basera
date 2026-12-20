import { FakeTable } from "../testing/fakeTable";
import { keys } from "../../shared/keys";
import type { Deps as PublicDeps } from "../public/handler";
import { audio, audioKey, summaryText, type Deps } from "./handler";

const NOW = new Date("2026-12-17T18:00:00Z");
const NIGHT = "2026-12-17";

const base = {
  night: NIGHT,
  origin: { id: "kashmere-gate" as const, name: "Kashmere Gate", nameHi: "कश्मीरी गेट" },
  coldCheck: { minC: 5.8, severity: "cold" },
  shelters: [{ name: "Yamuna Pushta 2", driveMinutes: 9 }],
  freeBedsNear: { total: 41, tag: "ESTIMATE" as const, shelters: 5 },
  reportsTonight: { reports: 0, people: 0, tag: "LIVE", points: [] },
};

describe("summaryText", () => {
  it("reads the same numbers the page shows", () => {
    const text = summaryText(base);
    expect(text).toContain("5.8 डिग्री");
    expect(text).toContain("लगभग 41 खाली बिस्तर");
    expect(text).toContain("Yamuna Pushta 2");
    expect(text).toContain("9 मिनट");
  });

  it("drops the word for about once the beds are LIVE", () => {
    const text = summaryText({ ...base, freeBedsNear: { ...base.freeBedsNear, tag: "LIVE" } });
    expect(text).toContain("पास 41 खाली बिस्तर");
    expect(text).not.toContain("लगभग");
  });

  it("says when there is no count instead of inventing one", () => {
    const text = summaryText({
      ...base,
      shelters: [],
      freeBedsNear: { total: null, tag: "ESTIMATE" },
    });
    expect(text).toContain("जानकारी अभी नहीं है");
    expect(text).not.toMatch(/\d+ खाली/);
  });

  it("reads the same numbers in English", () => {
    const text = summaryText(base, "en");
    expect(text).toContain("5.8 degrees");
    expect(text).toContain("about 41 free beds near Kashmere Gate");
    expect(text).toContain("Yamuna Pushta 2, 9 minutes by road");
    expect(text).not.toMatch(/[\u0900-\u097F]/);
  });

  it("says in English when there is no count", () => {
    const text = summaryText(
      { ...base, shelters: [], freeBedsNear: { total: null, tag: "ESTIMATE" } },
      "en",
    );
    expect(text).toContain("no count of free beds");
    expect(text).not.toMatch(/\d+ free/);
  });

  it("keeps the English file apart from the Hindi one", () => {
    expect(audioKey(NIGHT, "kashmere-gate", "a", "en")).toMatch(
      /^audio\/2026-12-17\/kashmere-gate-en-[0-9a-f]{12}\.mp3$/,
    );
  });

  it("changes the file name when the text changes", () => {
    expect(audioKey(NIGHT, "kashmere-gate", "a")).not.toBe(audioKey(NIGHT, "kashmere-gate", "b"));
    expect(audioKey(NIGHT, "kashmere-gate", "a")).toMatch(
      /^audio\/2026-12-17\/kashmere-gate-[0-9a-f]{12}\.mp3$/,
    );
  });
});

describe("audio", () => {
  it("asks Polly once a night for the same text", async () => {
    const table = new FakeTable();
    table.put({ ...keys.nightRun(NIGHT), severity: "mild", coldCheck: { minC: 9.6, tag: "LIVE" } });
    const stored = new Set<string>();
    const pollyTexts: string[] = [];
    const deps: Deps = {
      data: {
        ddb: table as unknown as PublicDeps["ddb"],
        routes: { send: async () => ({ RouteMatrix: [[]] }) } as unknown as PublicDeps["routes"],
        table: "basera-test",
        now: () => NOW,
      },
      s3: {
        send: async (cmd: { constructor: { name: string }; input: { Key: string } }) => {
          if (cmd.constructor.name === "HeadObjectCommand") {
            if (!stored.has(cmd.input.Key)) throw Object.assign(new Error(), { name: "NotFound" });
            return {};
          }
          stored.add(cmd.input.Key);
          return {};
        },
      } as unknown as Deps["s3"],
      polly: {
        send: async (cmd: { input: { Text: string; VoiceId: string } }) => {
          pollyTexts.push(`${cmd.input.VoiceId}:${cmd.input.Text}`);
          return { AudioStream: { transformToByteArray: async () => new Uint8Array([1, 2]) } };
        },
      } as unknown as Deps["polly"],
      bucket: "b",
      sign: async (_b, key) => `https://signed/${key}`,
    };

    const first = await audio(deps, "kashmere-gate");
    const second = await audio(deps, "kashmere-gate");
    expect(pollyTexts).toHaveLength(1);
    expect(pollyTexts[0]).toMatch(/^Kajal:/);
    expect(second.url).toBe(first.url);
    expect(first.text).toContain("9.6 डिग्री");
  });
});
