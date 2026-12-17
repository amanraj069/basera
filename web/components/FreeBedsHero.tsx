import type { Tag } from "@/lib/api";
import { DataTag } from "./DataTag";

export function FreeBedsHero({
  total,
  tag,
  shelters,
  originName,
}: {
  total: number | null;
  tag: Tag;
  shelters: number;
  originName: string;
}) {
  const how =
    tag === "LIVE"
      ? `Set by the caretakers at 22:00 across the ${shelters} nearest shelters to ${originName}.`
      : `Capacity minus the last night each shelter reported, across the ${shelters} nearest shelters to ${originName}.`;
  return (
    <section aria-labelledby="free-beds-label" className="flex flex-col gap-2">
      <h2 id="free-beds-label" className="flex flex-col">
        <span lang="hi" className="type-heading">
          आज रात आपके पास खाली बिस्तर
        </span>
        <span className="type-body-sm text-text-2">Free beds near you tonight</span>
      </h2>
      <div className="flex items-end gap-3">
        <span className="num-hero" data-testid="free-beds-total">
          {total}
        </span>
        <span className="pb-3">
          <DataTag
            tag={tag}
            source={
              tag === "LIVE"
                ? "Free beds set by each shelter's caretaker tonight"
                : "Worked out from the Delhi shelter board public occupancy pages"
            }
          />
        </span>
      </div>
      <p className="type-body-sm text-text-2">{how}</p>
    </section>
  );
}
