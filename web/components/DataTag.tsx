import type { Tag } from "@/lib/api";

// Shows where a number came from. Hover or focus shows the source.
export function DataTag({ tag, source }: { tag: Tag; source?: string }) {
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
          className="type-body-sm pointer-events-none invisible absolute top-full left-0 z-20 mt-1 w-64 rounded-control border border-line bg-surface p-3 text-text-2 normal-case opacity-0 shadow-float transition-opacity duration-[120ms] ease-basera group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 dark:shadow-none"
        >
          {source}
        </span>
      )}
    </span>
  );
}
