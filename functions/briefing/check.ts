// Runs on every crew briefing, written by the model or by the template.
// A briefing passes only when every number in it comes from the facts, and
// it names the 2 AM revisit on a severe night and never on a milder one.

import { HELPLINE, REVISIT_HOUR, totalPeople, type BriefingFacts } from "./facts";

export interface CheckResult {
  ok: boolean;
  problems: string[];
}

const DEVANAGARI = "०१२३४५६७८९";
const toLatin = (s: string) => s.replace(/[०-९]/g, (d) => String(DEVANAGARI.indexOf(d)));

// Numbers written as words count too, so the model cannot slip one past.
const WORDS: Record<string, number> = {
  एक: 1,
  दो: 2,
  तीन: 3,
  चार: 4,
  पाँच: 5,
  पांच: 5,
  छह: 6,
  छः: 6,
  सात: 7,
  आठ: 8,
  नौ: 9,
  दस: 10,
  ग्यारह: 11,
  बारह: 12,
  तेरह: 13,
  चौदह: 14,
  पंद्रह: 15,
  सोलह: 16,
  सत्रह: 17,
  अठारह: 18,
  उन्नीस: 19,
  बीस: 20,
  पच्चीस: 25,
  तीस: 30,
  चालीस: 40,
  पचास: 50,
  सौ: 100,
};
const ENGLISH: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  twelve: 12,
  twenty: 20,
};

export function numbersIn(text: string): number[] {
  const latin = toLatin(text);
  const out: number[] = [];
  // A minus sign that starts a number makes it negative, so a night of
  // -2 degrees is checked as -2. A dash between two numbers is not a sign.
  for (const m of latin.matchAll(/(?<![\p{L}\p{N}])[-\u2212]?\d+(?:\.\d+)?/gu))
    out.push(Number(m[0].replace("\u2212", "-")));
  for (const w of latin.split(/[\s,.।:;!?()"'-]+/)) {
    const n = WORDS[w] ?? ENGLISH[w.toLowerCase()];
    if (n !== undefined) out.push(n);
  }
  return out;
}

// Every number the facts allow, including digits inside shelter names.
export function allowedNumbers(f: BriefingFacts): Set<number> {
  const ok = new Set<number>([f.van, f.stops.length, totalPeople(f), HELPLINE]);
  if (f.minC !== null) {
    ok.add(f.minC);
    ok.add(Math.round(f.minC));
  }
  if (f.severity === "severe" && f.revisits) {
    ok.add(REVISIT_HOUR);
    ok.add(0); // 02:00 reads as 2 and 00
  }
  const shelters = new Set<string>();
  for (const s of f.stops) {
    ok.add(s.stop);
    ok.add(s.people);
    if (s.shelter) {
      ok.add(s.shelter.driveMinutes);
      shelters.add(s.shelter.name);
      for (const n of numbersIn(s.shelter.name)) ok.add(n);
    }
  }
  ok.add(shelters.size);
  return ok;
}

const REVISIT_RE = /(रात\s*)?(2|०२|२|दो)\s*बजे|02[:.]00|दोबारा|फिर से जा|revisit/i;
const TWO_AM_RE = /(2|२|दो)\s*बजे|02[:.]00/;

export function checkBriefing(text: string, f: BriefingFacts): CheckResult {
  const problems: string[] = [];
  if (!text.trim()) problems.push("empty briefing");
  const allowed = allowedNumbers(f);
  for (const n of numbersIn(text)) {
    if (!allowed.has(n)) problems.push(`number ${n} is not in tonight's facts`);
  }
  const severe = f.severity === "severe" && f.revisits;
  if (severe && !TWO_AM_RE.test(toLatin(text))) {
    problems.push("a severe night briefing must name the 2 AM revisit");
  }
  if (!severe && REVISIT_RE.test(text)) {
    problems.push(`a ${f.severity} night has no revisit, but the briefing mentions one`);
  }
  return { ok: problems.length === 0, problems: [...new Set(problems)] };
}

// A written briefing is spoken by a Hindi voice, so every word must be in
// Devanagari. Any letter from another script fails the draft. The template is
// not held to this, because it carries shelter names as the board spells them.
export function foreignWords(text: string): string[] {
  return [...new Set(text.match(/[^\p{Script=Devanagari}\P{L}]+/gu) ?? [])];
}

export function scriptProblems(text: string): string[] {
  return foreignWords(text).length ? ["the briefing has words that are not in Devanagari"] : [];
}
