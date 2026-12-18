import type { ColdCheck } from "@/lib/api";
import { istTime } from "@/lib/api";
import { DataTag } from "./DataTag";
import { T } from "./T";
import { Icon } from "./icons/Icon";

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
        <T
          en="The cold check runs at 18:00. The night runs from 22:00 either way."
          hi="ठंड की जाँच शाम 6 बजे होती है। रात 10 बजे से काम हर हाल में चलता है।"
        />
      </p>
    );
  }
  const copy = COPY[check.severity];
  const warn = check.severity !== "mild";
  const source = {
    en: `${check.source}, read ${istTime(check.readAt)} IST. Normal ${check.normalC ?? "unknown"}°C from ${check.normalSource}.`,
    hi: `${check.source}, ${istTime(check.readAt)} IST पर पढ़ा। सामान्य ${check.normalC ?? "अज्ञात"}°C, ${check.normalSource} से।`,
  };
  if (compact) {
    return (
      <span
        className={`type-body-sm inline-flex items-center gap-2 ${warn ? "text-waiting" : "text-text-2"}`}
        data-testid="cold-check"
      >
        <span className="truncate">
          <T
            en={
              <>
                Safdarjung tonight <span className="tabular-nums">{check.minC.toFixed(1)}°C</span>.{" "}
                {copy.en}
              </>
            }
            hi={
              <>
                सफ़दरजंग आज रात <span className="tabular-nums">{check.minC.toFixed(1)}°C</span>।{" "}
                {copy.hi}
              </>
            }
          />
        </span>
        <DataTag tag="LIVE" source={source} />
      </span>
    );
  }
  return (
    <div
      className="card type-body-sm flex flex-wrap items-center gap-3 px-4 py-3"
      data-testid="cold-check"
      data-severity={check.severity}
    >
      <span
        className="inline-flex shrink-0 text-text-2"
        style={{ ["--icon-solid" as string]: warn ? "var(--waiting)" : "currentColor" }}
      >
        <Icon name="night" size={20} />
      </span>
      <span>
        <T
          en={
            <>
              Safdarjung tonight <span className="tabular-nums">{check.minC.toFixed(1)}°C</span>.{" "}
              {copy.en}
            </>
          }
          hi={
            <>
              सफ़दरजंग आज रात <span className="tabular-nums">{check.minC.toFixed(1)}°C</span>।{" "}
              {copy.hi}
            </>
          }
        />
      </span>
      <DataTag tag="LIVE" source={source} />
    </div>
  );
}
