// The briefing code writes when the model's briefing fails the check or
// Bedrock is not reachable. Same facts, same check.

import { HELPLINE, totalPeople, type BriefingFacts } from "./facts";

const SEVERITY: Record<BriefingFacts["severity"], string> = {
  mild: "आज रात ठंड सामान्य है।",
  cold: "आज रात ठंडी रात है।",
  severe: "आज रात बहुत ठंडी रात है।",
};

const people = (n: number) => (n === 1 ? "1 व्यक्ति" : `${n} लोग`);

export function templateBriefing(f: BriefingFacts): string {
  const parts = [`वैन ${f.van} की आज रात की ब्रीफ़िंग।`];
  if (f.minC !== null) parts.push(`सफ़दरजंग में आज रात ${f.minC} डिग्री।`);
  parts.push(SEVERITY[f.severity]);
  parts.push(`आज ${f.stops.length} स्टॉप हैं, कुल ${people(totalPeople(f))}।`);
  for (const s of f.stops) {
    parts.push(
      s.shelter
        ? `स्टॉप ${s.stop}: ${people(s.people)}, ${s.shelter.name} तक ${s.shelter.driveMinutes} मिनट।`
        : `स्टॉप ${s.stop}: ${people(s.people)}, अभी कोई खाली बिस्तर नहीं मिला।`,
    );
  }
  parts.push(
    f.severity === "severe" && f.revisits
      ? "जो मना करें उन्हें कंबल दें और कारण दर्ज करें। रात 2 बजे हम उनके पास दोबारा जाएँगे।"
      : "जो मना करें उन्हें कंबल दें और कारण दर्ज करें।",
  );
  parts.push(
    `व्यक्ति तभी गिना जाएगा जब आप उन्हें शेल्टर पर छोड़ दें। किसी को डॉक्टर चाहिए तो ${HELPLINE} पर कॉल करें।`,
  );
  return parts.join(" ");
}
