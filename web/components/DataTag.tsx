import type { Tag } from "@/lib/api";

// Shows where a number came from. Hover or focus shows the source.
export function DataTag({
  tag,
  source,
  align = "start",
}: {
  tag: Tag;
  source?: string;
  // "end" opens the source to the left, for tags near the right edge.
  align?: "start" | "end";
}) {
  const live = tag === "LIVE";
  return (
    <span className="group relative inline-flex align-middle">
      <span
        tabIndex={source ? 0 : undefined}
        aria-label={source ? `${tag}. ${source}` : tag}
        className={`type-label inline-flex items-center gap-1 rounded-tag border px-1.5 py-0.5 ${
          live ? "border-sheltered text-sheltered" : "border-line-strong text-text-2"
        }`}
      >
        {live && <span aria-hidden="true" className="inline-block size-1.5 bg-sheltered" />}
        {tag}
      </span>
      {source && (
        <span
          role="tooltip"
          className={`type-body-sm pointer-events-none absolute top-full z-20 mt-1 hidden w-64 max-w-[calc(100vw-32px)] rounded-control border border-line bg-surface p-3 text-text-2 normal-case shadow-float group-focus-within:block group-hover:block dark:border-line-strong dark:shadow-none ${
            align === "end" ? "right-0" : "left-0"
          }`}
        >
          {source}
        </span>
      )}
    </span>
  );
}
