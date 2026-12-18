import type { ColdCheck } from "@/lib/api";
import { istTime } from "@/lib/api";
import { DataTag } from "@/components/DataTag";
import { T } from "@/components/T";
import { SceneTile } from "./Scenes";

// The same words as the cold check line on the team screens.
const COPY = {
  mild: {
    hi: "IMD की ठंड सीमा से ऊपर। गाड़ियाँ हमेशा की तरह चलेंगी।",
    en: "Above the IMD cold threshold. Vans run as usual.",
  },
  cold: {
    hi: "IMD सीमा के हिसाब से ठंडी रात।",
    en: "Cold night by the IMD threshold.",
  },
  severe: {
    hi: "IMD सीमा के हिसाब से बहुत ठंडी रात। मना करने वालों के पास रात 2 बजे फिर जाएँगे।",
    en: "Severe cold night by the IMD threshold. Refusals get a 2 AM revisit.",
  },
};

const CARD =
  "flex w-[368px] shrink-0 items-center gap-4 rounded-panel bg-surface p-3 pr-5 shadow-[var(--highlight),0_0_0_1px_var(--line),var(--sh-xs),0_4px_12px_-6px_rgba(16,42,68,0.08)] max-lg:w-full";

// Tonight's reading as a small card in the page head: the cold night
// drawing, the reading, and one line on what it changes. It sets how hard
// the night is and never closes it.
export function ColdPill({ check }: { check: ColdCheck | null }) {
  if (!check) {
    return (
      <div className={CARD} data-testid="cold-check">
        <SceneTile id="cold" className="aspect-[16/11] w-[128px] shrink-0" />
        <div className="min-w-0">
          <p className="type-label text-text-3">
            <T en="Tonight's cold check" hi="आज रात की ठंड की जाँच" />
          </p>
          <p className="type-heading mt-0.5">
            <T en="Runs at 18:00" hi="शाम 6 बजे होगी" />
          </p>
          <p className="type-caption mt-1 text-text-2">
            <T en="The night runs from 22:00 either way." hi="रात 10 बजे से काम हर हाल में चलता है।" />
          </p>
        </div>
      </div>
    );
  }
  const copy = COPY[check.severity];
  const warn = check.severity !== "mild";
  const source = {
    en: `${check.source}, read ${istTime(check.readAt)} IST. Normal ${check.normalC ?? "unknown"}°C from ${check.normalSource}.`,
    hi: `${check.source}, ${istTime(check.readAt)} IST पर पढ़ा। सामान्य ${check.normalC ?? "अज्ञात"}°C, ${check.normalSource} से।`,
  };
  return (
    <div className={CARD} data-testid="cold-check" data-severity={check.severity}>
      <SceneTile id="cold" className="aspect-[16/11] w-[128px] shrink-0" />
      <div className="min-w-0">
        <p className="type-label text-text-3">
          <T en="Safdarjung tonight" hi="सफ़दरजंग आज रात" />
        </p>
        <p className={`type-heading mt-0.5 tabular-nums ${warn ? "text-brand" : ""}`}>
          {check.minC.toFixed(1)}°C
          <DataTag tag="LIVE" source={source} />
        </p>
        <p className="type-caption mt-1 text-text-2">
          <T en={copy.en} hi={copy.hi} />
        </p>
      </div>
    </div>
  );
}
