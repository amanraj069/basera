import type { ReactNode } from "react";
import { NightBand } from "./NightBand";

// One column width for every page, so each edge lines up with the logo.
export const CONTAINER = "mx-auto w-full max-w-[1200px] px-6 max-sm:px-4";
// The wider shell for the working screens: replay, control room, crew, shelter.
export const SHELL = "mx-auto w-full max-w-[1440px] px-6 max-sm:px-4";

// The same night band at the top of every content page. Pass T with fixed
// so the band keeps its size when the language changes.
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
    <NightBand>
      <div
        className={`${CONTAINER} flex flex-wrap items-end justify-between gap-x-12 gap-y-6 pt-20 pb-16 max-sm:pt-12 max-sm:pb-10`}
      >
        <div className="max-w-[760px]">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1 className={`type-h2 font-[300] tracking-[-0.03em] ${eyebrow ? "mt-5" : ""}`}>
            {title}
          </h1>
          {lead && <p className="type-lead mt-5 max-w-[34em] text-text-2">{lead}</p>}
        </div>
        {aside}
      </div>
    </NightBand>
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

// A home section heading: eyebrow, title, lead. Split puts the lead on the
// right, center stacks everything in the middle.
export function SectionHead({
  eyebrow,
  title,
  lead,
  align = "split",
  id,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  align?: "split" | "center";
  id?: string;
}) {
  if (align === "center")
    return (
      <div className="mx-auto flex max-w-[720px] flex-col items-center text-center">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id} className="type-h2 mt-4">
          {title}
        </h2>
        {lead && <p className="type-lead mt-4 max-w-[34em] text-text-2">{lead}</p>}
      </div>
    );
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
      <div className="max-w-[560px]">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id} className="type-h2 mt-4">
          {title}
        </h2>
      </div>
      {lead && <p className="type-body max-w-[400px] text-text-2">{lead}</p>}
    </div>
  );
}
