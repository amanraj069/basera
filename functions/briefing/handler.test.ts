import { FakeTable } from "../testing/fakeTable";
import { keys } from "../../shared/keys";
import { chatWriter, firstToAnswer, writeBriefing, type Deps } from "./handler";

const NIGHT = "2026-12-17";

function setup(severity: "mild" | "severe", write: Deps["write"], plant = false) {
  const table = new FakeTable();
  table.put({
    ...keys.nightRun(NIGHT),
    type: "NightRun",
    night: NIGHT,
    runId: "run1",
    demo: true,
    planSeverity: severity,
    plantWrongCount: plant,
    coldCheck: { minC: 9.6 },
  });
  table.put({ ...keys.van(NIGHT, 1), type: "Van", runId: "run1", van: 1, crew: "crew1" });
  const stop = (n: number, people: number, name: string, mins: number) =>
    table.put({
      ...keys.stop(NIGHT, 1, n),
      type: "Stop",
      runId: "run1",
      van: 1,
      stop: n,
      people,
      shelter: { code: String(n), name, driveMinutes: mins },
    });
  stop(1, 1, "Mori Gate Terminal - 2", 3);
  stop(2, 2, "A-Block Motia Khan", 4);
  const spoken: string[] = [];
  const stored: string[] = [];
  const deps: Deps = {
    ddb: table as unknown as Deps["ddb"],
    polly: {
      send: (cmd: { input: { Text: string } }) => {
        spoken.push(cmd.input.Text);
        return Promise.resolve({
          AudioStream: { transformToByteArray: async () => new Uint8Array([1]) },
        });
      },
    } as unknown as Deps["polly"],
    s3: {
      send: (cmd: { input: { Key: string } }) => {
        stored.push(cmd.input.Key);
        return Promise.resolve({});
      },
    } as unknown as Deps["s3"],
    bucket: "raw",
    write,
    now: () => new Date("2026-12-17T17:00:00Z"),
  };
  return { table, deps, spoken, stored };
}

const input = { table: "basera-test", night: NIGHT, runId: "run1", van: 1 };
const GOOD =
  "आज 2 स्टॉप हैं, कुल 3 लोग। स्टॉप 1 से मोरी गेट टर्मिनल - 2 तक 3 मिनट। जो मना करें उन्हें कंबल दें और कारण दर्ज करें। व्यक्ति तभी गिना जाएगा जब आप उन्हें शेल्टर पर छोड़ दें।";

describe("crew briefing", () => {
  it("keeps a model briefing that passes the check, tagged AI WRITTEN", async () => {
    const { table, deps, spoken, stored } = setup("mild", async () => GOOD);
    const b = await writeBriefing(deps, input);
    expect(b).toMatchObject({ source: "model", tag: "AI WRITTEN", why: null, planted: false });
    expect(spoken).toEqual([GOOD]);
    expect(stored[0]).toMatch(/^audio\/2026-12-17\/briefing-van1-[0-9a-f]{12}\.mp3$/);
    expect(table.get(keys.van(NIGHT, 1))!.briefing).toMatchObject({ text: GOOD, source: "model" });
  });

  it("rejects a draft with a word outside Devanagari and uses the template", async () => {
    const { deps } = setup("mild", async () => GOOD.replace("।", " shelter।"));
    const b = await writeBriefing(deps, input);
    expect(b.source).toBe("template");
    expect(b.why).toBe("The written briefing was not fully in Hindi script.");
    expect(b.problems).toEqual(["the briefing has words that are not in Devanagari"]);
  });

  it("asks once more when a draft slips into another script, and keeps a clean second draft", async () => {
    const asked: string[] = [];
    const { deps } = setup("mild", async (_system, user) => {
      asked.push(user);
      return asked.length === 1 ? GOOD.replace("।", " shelter।") : GOOD;
    });
    const b = await writeBriefing(deps, input);
    expect(b).toMatchObject({ source: "model", why: null });
    expect(asked).toHaveLength(2);
    expect(asked[1]).toContain("not in Devanagari: shelter.");
  });

  it("rejects a planted wrong count and uses the template", async () => {
    const { deps, spoken } = setup("mild", async () => GOOD, true);
    const b = await writeBriefing(deps, input);
    expect(b.planted).toBe(true);
    expect(b.source).toBe("template");
    expect(b.tag).toBe("SIMULATED");
    expect(b.why).toBe("The written briefing had a wrong number.");
    expect(b.problems).toContain("number 11 is not in tonight's facts");
    expect(spoken[0]).toContain("आज 2 स्टॉप हैं, कुल 3 लोग।");
  });

  it("uses the template when Bedrock does not answer", async () => {
    const { deps } = setup("severe", async () => {
      throw Object.assign(new Error("Operation not allowed"), { name: "ValidationException" });
    });
    const b = await writeBriefing(deps, input);
    expect(b.source).toBe("template");
    expect(b.why).toBe("The writing service did not answer.");
    expect(b.text).toContain("रात 2 बजे");
  });

  it("asks a severe night for the 2 AM revisit and a mild night for none", async () => {
    const asked: string[] = [];
    const write = async (system: string) => {
      asked.push(system);
      return GOOD;
    };
    await writeBriefing(setup("severe", write).deps, input);
    await writeBriefing(setup("mild", write).deps, input);
    expect(asked[0]).toContain("2 बजे रात");
    expect(asked[1]).toContain("Do not mention any return visit");
  });

  it("refuses a severe model briefing that leaves out the revisit", async () => {
    const { deps } = setup("severe", async () => GOOD);
    const b = await writeBriefing(deps, input);
    expect(b.source).toBe("template");
    expect(b.problems).toContain("a severe night briefing must name the 2 AM revisit");
  });

  it("records which model wrote the briefing", async () => {
    const { deps } = setup("mild", async () => ({ text: GOOD, model: "second-model" }));
    const b = await writeBriefing(deps, input);
    expect(b.source).toBe("model");
    expect(b.model).toBe("second-model");
    expect(b.tag).toBe("AI WRITTEN");
  });

  it("checks the second writer's numbers like any other", async () => {
    const { deps } = setup("mild", async () => ({
      text: GOOD.replace(/[0-9]+/, "97"),
      model: "second-model",
    }));
    const b = await writeBriefing(deps, input);
    expect(b.source).toBe("template");
    expect(b.model).toBeUndefined();
    expect(b.why).toBe("The written briefing had a wrong number.");
  });
});

describe("the writers", () => {
  const refused = async () => {
    throw Object.assign(new Error("Operation not allowed"), { name: "ValidationException" });
  };

  it("falls to the second writer when the first does not answer", async () => {
    const write = firstToAnswer([refused, async () => ({ text: "ok", model: "second-model" })]);
    expect(await write("s", "u")).toEqual({ text: "ok", model: "second-model" });
  });

  it("never asks the second writer when the first answers", async () => {
    const second = jest.fn();
    const write = firstToAnswer([async () => "first", second]);
    expect(await write("s", "u")).toBe("first");
    expect(second).not.toHaveBeenCalled();
  });

  it("throws the last error when no writer answers", async () => {
    await expect(firstToAnswer([refused, refused])("s", "u")).rejects.toThrow(
      "Operation not allowed",
    );
  });

  it("sends the prompts to the endpoint and reads the text back", async () => {
    const fetcher = jest.fn(async () => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: "नमस्ते" } }] }),
    })) as unknown as typeof fetch;
    const write = chatWriter({ url: "https://writer.test/v1", key: "k", model: "m" }, fetcher);
    expect(await write("sys", "usr")).toEqual({ text: "नमस्ते", model: "m" });
    const [url, init] = (fetcher as unknown as jest.Mock).mock.calls[0];
    expect(url).toBe("https://writer.test/v1");
    expect(JSON.parse(init.body).messages).toEqual([
      { role: "system", content: "sys" },
      { role: "user", content: "usr" },
    ]);
  });

  it("treats a refusal from the endpoint as no answer", async () => {
    const fetcher = (async () => ({ ok: false, status: 401 })) as unknown as typeof fetch;
    const write = chatWriter({ url: "https://writer.test/v1", key: "k", model: "m" }, fetcher);
    await expect(write("s", "u")).rejects.toThrow("writer answered 401");
  });
});
