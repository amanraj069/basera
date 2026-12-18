import type { ReactNode } from "react";
import { NightBand } from "@/components/NightBand";
import { CONTAINER } from "@/components/Page";

// The raised surface used across the public pages: a hairline ring and a
// soft shadow, no border.
export const PANEL =
  "rounded-panel bg-surface shadow-[var(--highlight),0_0_0_1px_var(--line),var(--sh-xs),0_4px_12px_-6px_rgba(16,42,68,0.08)]";

// Glass on the night band, for what sits beside the page title.
export const GLASS =
  "rounded-panel bg-white/[0.04] shadow-[var(--highlight),0_0_0_1px_var(--frame-line)] backdrop-blur-md";

// A shorter night band, so the page's main task shows without scrolling.
// The slot under the lead and the one at the right hold what changes tonight.
export function CompactHead({
  title,
  lead,
  below,
  aside,
}: {
  title: ReactNode;
  lead?: ReactNode;
  below?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <NightBand>
      <div
        className={`${CONTAINER} flex items-center justify-between gap-x-12 gap-y-6 pt-10 pb-9 max-lg:flex-col max-lg:items-stretch max-sm:pt-8 max-sm:pb-7`}
      >
        <div className="max-w-[640px] min-w-0">
          <h1 className="type-h2 font-[300] tracking-[-0.03em]">{title}</h1>
          {lead && <p className="type-lead mt-3 max-w-[40em] text-text-2">{lead}</p>}
          {below && <div className="mt-4">{below}</div>}
        </div>
        {aside}
      </div>
    </NightBand>
  );
}
