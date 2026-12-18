import type { ReactNode } from "react";
import type { Tag } from "@/lib/api";
import { DataTag } from "./DataTag";
import { T } from "./T";
import { Count } from "./Count";

// Tonight's total at the top of the shelter panel, with the listen button
// at the end of the row.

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
      className="flex items-center justify-between gap-6 border-b border-line bg-surface-sunken/60 px-6 py-5 max-sm:flex-col max-sm:items-stretch max-sm:px-4"
    >
      <div className="min-w-0">
        <h2 id="free-beds-label" className="type-label text-text-2">
          <T en="Free beds near you tonight" hi="आज रात आपके पास खाली बिस्तर" />
        </h2>
        <div className="mt-1 flex items-end gap-4">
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
          <p className="type-caption max-w-[30em] pb-2 text-text-2">
            <T en={how.en} hi={how.hi} />
          </p>
        </div>
      </div>
      {children}
    </section>
  );
}
