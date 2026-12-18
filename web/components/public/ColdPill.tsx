import type { ColdCheck } from "@/lib/api";
import { istTime } from "@/lib/api";
import { DataTag } from "@/components/DataTag";
import { T } from "@/components/T";
import { Icon } from "@/components/icons/Icon";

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

const PILL =
  "type-body-sm inline-flex max-w-full items-center gap-2.5 rounded-full bg-surface py-1.5 pr-4 pl-2.5 text-text-2 shadow-[var(--highlight),0_0_0_1px_var(--line),var(--sh-xs)] max-sm:items-start max-sm:rounded-panel max-sm:py-2";

// Tonight's reading as one pill in the page head. It sets how hard the
// night is and never closes it.
export function ColdPill({ check }: { check: ColdCheck | null }) {
  if (!check) {
    return (
      <p className={PILL} data-testid="cold-check">
        <span className="inline-flex shrink-0 text-text-2 max-sm:mt-px">
          <Icon name="night" size={20} />
        </span>
        <span>
          <T
            en="The cold check runs at 18:00. The night runs from 22:00 either way."
            hi="ठंड की जाँच शाम 6 बजे होती है। रात 10 बजे से काम हर हाल में चलता है।"
          />
        </span>
      </p>
    );
  }
  const copy = COPY[check.severity];
  const warn = check.severity !== "mild";
  const source = {
    en: `${check.source}, read ${istTime(check.readAt)} IST. Normal ${check.normalC ?? "unknown"}°C from ${check.normalSource}.`,
    hi: `${check.source}, ${istTime(check.readAt)} IST पर पढ़ा। सामान्य ${check.normalC ?? "अज्ञात"}°C, ${check.normalSource} से।`,
  };
  return (
    <div className={PILL} data-testid="cold-check" data-severity={check.severity}>
      <span
        className={`inline-flex shrink-0 max-sm:mt-px ${warn ? "text-brand" : "text-text-2"}`}
        style={{ ["--icon-solid" as string]: warn ? "var(--brand)" : "currentColor" }}
      >
        <Icon name="night" size={20} />
      </span>
      <span>
        <T
          en={
            <>
              Safdarjung tonight{" "}
              <span className="font-[500] tabular-nums">{check.minC.toFixed(1)}°C</span>. {copy.en}
            </>
          }
          hi={
            <>
              सफ़दरजंग आज रात{" "}
              <span className="font-[500] tabular-nums">{check.minC.toFixed(1)}°C</span>। {copy.hi}
            </>
          }
        />
      </span>
      <DataTag tag="LIVE" source={source} />
    </div>
  );
}
