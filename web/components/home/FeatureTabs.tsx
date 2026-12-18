"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useLang } from "@/lib/lang";

export type Feature = {
  id: string;
  tab: ReactNode;
  title: ReactNode;
  body: ReactNode;
  points: { title: ReactNode; body: ReactNode }[];
  mock: ReactNode;
};

// One feature at a time: a row of tabs, the words on the left and a small
// working piece of the product on the right.
export function FeatureTabs({ features }: { features: Feature[] }) {
  const [active, setActive] = useState(0);
  const lang = useLang();
  const base = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKey(e: KeyboardEvent) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (active + step + features.length) % features.length;
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <div>
      <div className="flex justify-center">
        <div
          role="tablist"
          aria-label={lang === "hi" ? "खूबियाँ" : "Features"}
          onKeyDown={onKey}
          className="flex max-w-full gap-1 overflow-x-auto rounded-[10px] border border-line bg-surface p-1 shadow-xs"
        >
          {features.map((f, i) => (
            <button
              key={f.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${f.id}`}
              aria-selected={i === active}
              aria-controls={`${base}-panel-${f.id}`}
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              className={`type-body-sm rounded-[7px] px-3.5 py-1.5 font-[500] whitespace-nowrap transition-colors duration-150 ${
                i === active ? "bg-text text-bg" : "text-text-2 hover:bg-panel hover:text-text"
              }`}
            >
              {f.tab}
            </button>
          ))}
        </div>
      </div>
      {features.map((f, i) => (
        <div
          key={f.id}
          role="tabpanel"
          id={`${base}-panel-${f.id}`}
          aria-labelledby={`${base}-tab-${f.id}`}
          hidden={i !== active}
          className="mt-10 grid grid-cols-[1fr_1.15fr] items-center gap-12 max-lg:grid-cols-1 max-lg:gap-8"
        >
          <div className="max-w-[460px]">
            <h3 className="font-display text-[30px] leading-[36px] font-[500] tracking-[-0.03em]">
              {f.title}
            </h3>
            <p className="mt-3 text-text-2">{f.body}</p>
            <ul className="mt-7 flex flex-col gap-4">
              {f.points.map((p, j) => (
                <li key={j} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-[3px] flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border border-line-strong bg-surface"
                  >
                    <span className="size-1.5 rounded-[2px] bg-brand" />
                  </span>
                  <span>
                    <span className="type-body-sm block font-[600]">{p.title}</span>
                    <span className="type-body-sm block text-text-2">{p.body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card relative overflow-hidden bg-panel p-8 max-sm:p-4">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 [background-image:radial-gradient(var(--line-strong)_1px,transparent_1px)] [background-size:18px_18px] opacity-60"
            />
            <div className="relative">{f.mock}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
