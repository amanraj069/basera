import type { ReactNode } from "react";
import type { Tag } from "@/lib/api";
import { DataTag } from "./DataTag";
import { T } from "./T";
import { Count } from "./Count";
import { GLASS } from "./public/Head";

// Tonight's total on the night band, with the listen button at the end of
// the row.

export function FreeBedsHero({
  total,
  tag,
  shelters,
  originName,
  originNameHi,
  children,
}: {
  total: number | null;
  tag: Tag;
  shelters: number;
  originName: string;
  originNameHi: string;
  children?: ReactNode;
}) {
  const how =
    tag === "LIVE"
      ? {
          en: `Set by the caretakers at 22:00 across the ${shelters} nearest shelters to ${originName}.`,
          hi: `${originNameHi} के ${shelters} सबसे पास के आश्रयों में देखभालकर्ताओं ने रात 10 बजे दर्ज किए।`,
        }
      : {
          en: `Capacity minus the last night each shelter reported, across the ${shelters} nearest shelters to ${originName}.`,
          hi: `${originNameHi} के ${shelters} सबसे पास के आश्रयों की क्षमता में से हर आश्रय की पिछली बताई गई रात घटाकर।`,
        };
  return (
    <section
      aria-labelledby="free-beds-label"
      className={`${GLASS} w-[368px] shrink-0 p-5 max-lg:w-full`}
    >
      <h2 id="free-beds-label" className="type-label text-text-2">
        <T en="Free beds near you tonight" hi="आज रात आपके पास खाली बिस्तर" />
      </h2>
      <div className="mt-1 flex items-end justify-between gap-4">
        <span className="flex items-end gap-3">
          <span className="num-hero" data-testid="free-beds-total">
            {total === null ? total : <Count to={total} />}
          </span>
          <DataTag
            tag={tag}
            source={
              tag === "LIVE"
                ? "Free beds set by each shelter's caretaker tonight"
                : "Worked out from the Delhi shelter board public occupancy pages"
            }
          />
        </span>
        {children}
      </div>
      <p className="type-caption mt-3 text-text-2">
        <T en={how.en} hi={how.hi} />
      </p>
    </section>
  );
}
