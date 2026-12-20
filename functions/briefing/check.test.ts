import { checkBriefing, numbersIn } from "./check";
import type { BriefingFacts } from "./facts";
import { templateBriefing } from "./template";

const facts = (severity: BriefingFacts["severity"]): BriefingFacts => ({
  night: "2026-12-17",
  van: 1,
  severity,
  minC: 9.6,
  revisits: severity === "severe",
  stops: [
    { stop: 1, people: 1, shelter: { name: "Mori Gate Terminal - 2", driveMinutes: 3 } },
    { stop: 2, people: 1, shelter: { name: "Porta Cabin-1, Dangal Maidan", driveMinutes: 6 } },
    { stop: 3, people: 2, shelter: { name: "A-Block Motia Khan", driveMinutes: 3 } },
  ],
});

describe("numbersIn", () => {
  it("reads Latin digits, Devanagari digits and number words", () => {
    expect(numbersIn("स्टॉप ३ पर 2 लोग, नौ मिनट, 9.6 डिग्री")).toEqual([3, 2, 9.6, 9]);
  });
});

describe("a night below zero", () => {
  const frosty = { ...facts("severe"), minC: -7 };

  it("reads a leading minus as part of the number, and a dash between numbers as a dash", () => {
    expect(numbersIn("आज रात -2 डिग्री")).toEqual([-2]);
    expect(numbersIn("Porta Cabin-1 और 22:00-04:00")).toEqual([1, 22, 0, 4, 0]);
  });

  it("lets the template pass its own check", () => {
    expect(checkBriefing(templateBriefing(frosty), frosty)).toEqual({ ok: true, problems: [] });
  });

  it("rejects the temperature written without its minus", () => {
    const text = templateBriefing(frosty).replace("-7 डिग्री", "7 डिग्री");
    expect(text).not.toBe(templateBriefing(frosty));
    expect(checkBriefing(text, frosty).ok).toBe(false);
  });
});

describe("briefing check", () => {
  it("passes a briefing whose numbers all come from the facts", () => {
    const text =
      "आज 3 स्टॉप हैं, कुल 4 लोग। स्टॉप 1 से Mori Gate Terminal - 2 तक 3 मिनट। जो मना करें उन्हें कंबल दें। व्यक्ति तभी गिना जाएगा जब आप उन्हें शेल्टर पर छोड़ दें।";
    expect(checkBriefing(text, facts("mild"))).toEqual({ ok: true, problems: [] });
  });

  it("rejects a planted wrong count", () => {
    const text = "आज 3 स्टॉप हैं, कुल 11 लोग। जो मना करें उन्हें कंबल दें।";
    const r = checkBriefing(text, facts("mild"));
    expect(r.ok).toBe(false);
    expect(r.problems).toContain("number 11 is not in tonight's facts");
  });

  it("rejects a wrong count written as a word or in Devanagari digits", () => {
    expect(checkBriefing("कुल सात लोग हैं।", facts("mild")).ok).toBe(false);
    expect(checkBriefing("कुल ७ लोग हैं।", facts("mild")).ok).toBe(false);
  });

  it("rejects a severe briefing that leaves out the 2 AM revisit", () => {
    const r = checkBriefing("आज 3 स्टॉप हैं। जो मना करें उन्हें कंबल दें।", facts("severe"));
    expect(r.problems).toContain("a severe night briefing must name the 2 AM revisit");
  });

  it("rejects a mild briefing that promises a revisit", () => {
    const r = checkBriefing("मना करने वालों के पास रात 2 बजे दोबारा जाएँगे।", facts("mild"));
    expect(r.ok).toBe(false);
  });
});

describe("template briefing", () => {
  it.each(["mild", "cold", "severe"] as const)("passes its own check on a %s night", (s) => {
    expect(checkBriefing(templateBriefing(facts(s)), facts(s))).toEqual({ ok: true, problems: [] });
  });

  it("names the 2 AM revisit on a severe night and not on a mild one", () => {
    expect(templateBriefing(facts("severe"))).toContain("रात 2 बजे");
    expect(templateBriefing(facts("mild"))).not.toMatch(/2 बजे|दोबारा/);
  });

  it("reads every stop with its people and shelter", () => {
    const t = templateBriefing(facts("cold"));
    expect(t).toContain("आज 3 स्टॉप हैं, कुल 4 लोग।");
    expect(t).toContain("स्टॉप 2: 1 व्यक्ति, Porta Cabin-1, Dangal Maidan तक 6 मिनट।");
  });
});
