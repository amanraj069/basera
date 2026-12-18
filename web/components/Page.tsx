import type { ReactNode } from "react";

// One column width for every page, so each edge lines up with the logo.
export const CONTAINER = "mx-auto w-full max-w-[1200px] px-6 max-sm:px-4";

// The same heading block at the top of every content page. Pass T with
// fixed so the block keeps its size when the language changes.
export function PageHead({
  eyebrow,
  title,
  lead,
  aside,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6 border-b border-line pb-10">
      <div className="max-w-[720px]">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className={`type-display text-gradient pb-1 ${eyebrow ? "mt-3" : ""}`}>{title}</h1>
        {lead && <p className="type-lead mt-3 max-w-[38em] text-text-2">{lead}</p>}
      </div>
      {aside}
    </div>
  );
}

// A section with its heading on the left and its content on the right.
export function SideSection({
  id,
  labelId,
  title,
  sub,
  children,
}: {
  id?: string;
  labelId: string;
  title: ReactNode;
  sub?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelId}
      className="grid scroll-mt-24 grid-cols-[minmax(0,340px)_minmax(0,1fr)] gap-12 border-b border-line py-12 last:border-b-0 max-lg:grid-cols-1 max-lg:gap-5"
    >
      <div>
        <h2 id={labelId} className="type-title">
          {title}
        </h2>
        {sub && <p className="type-body-sm mt-2 text-text-2">{sub}</p>}
      </div>
      <div className="flex min-w-0 flex-col gap-3">{children}</div>
    </section>
  );
}
