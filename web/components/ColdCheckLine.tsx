import type { ColdCheck } from "@/lib/api";
import { istTime } from "@/lib/api";
import { DataTag } from "./DataTag";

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

// Tonight's reading and what it changes. Warning text, never a banner.
export function ColdCheckLine({
  check,
  compact = false,
}: {
  check: ColdCheck | null;
  compact?: boolean;
}) {
  if (!check) {
    return (
      <p className="type-body-sm text-text-2" data-testid="cold-check">
        The cold check runs at 18:00. The night runs from 22:00 either way.
      </p>
    );
  }
  const copy = COPY[check.severity];
  const warn = check.severity !== "mild";
  const source = `${check.source}, read ${istTime(check.readAt)} IST. Normal ${check.normalC ?? "unknown"}°C from ${check.normalSource}.`;
  if (compact) {
    return (
      <span
        className={`type-body-sm inline-flex items-center gap-2 ${warn ? "text-waiting" : "text-text-2"}`}
        data-testid="cold-check"
      >
        <span className="truncate">
          Safdarjung tonight <span className="font-mono">{check.minC.toFixed(1)}°C</span>. {copy.en}
        </span>
        <DataTag tag="LIVE" source={source} />
      </span>
    );
  }
  return (
    <div className="flex flex-col gap-1" data-testid="cold-check" data-severity={check.severity}>
      <p lang="hi" className={warn ? "text-waiting" : "text-text"}>
        सफ़दरजंग आज रात <span className="font-mono">{check.minC.toFixed(1)}°C</span>। {copy.hi}
      </p>
      <p className="type-body-sm flex flex-wrap items-center gap-2 text-text-2">
        <span>
          Safdarjung tonight <span className="font-mono">{check.minC.toFixed(1)}°C</span>. {copy.en}
        </span>
        <DataTag tag="LIVE" source={source} />
      </p>
    </div>
  );
}
