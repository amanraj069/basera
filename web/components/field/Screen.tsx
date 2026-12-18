"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Display } from "@/lib/night";
import { useLang, type Words } from "@/lib/lang";
import { Snowflake } from "@/components/Snowflake";
import { StateGlyph } from "@/components/StateGlyph";
import { T } from "@/components/T";
import { Scene, type SceneId } from "./Scenes";

// A raised surface: hairline ring, light from above, a soft shadow.
export const PANEL =
  "rounded-panel bg-surface shadow-[var(--highlight),0_0_0_1px_var(--line),var(--sh-xs),0_4px_12px_-6px_rgba(16,42,68,0.08)]";
// A sunken well inside a panel.
export const WELL =
  "rounded-tile bg-surface-sunken shadow-[inset_0_1px_2px_rgba(16,42,68,0.08),0_0_0_1px_var(--line)]";
// A floating surface, the same recipe as the islands on the home page map.
export const ISLAND =
  "rounded-panel bg-surface/90 shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-md)] backdrop-blur-xl";
const TILE =
  "shrink-0 overflow-hidden rounded-panel bg-brand-tint shadow-[var(--highlight),0_0_0_1px_var(--line)]";

// The head of a working screen: a drawing, who the screen is for and its title.
export function ScreenHead({
  scene,
  role,
  title,
  aside,
}: {
  scene: SceneId;
  role: ReactNode;
  title: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <header className="flex items-center gap-5 max-sm:gap-4">
      <div className={`${TILE} h-[108px] w-[192px] max-sm:h-[72px] max-sm:w-[128px]`}>
        <Scene id={scene} />
      </div>
      <div className="min-w-0">
        <p className="type-label text-text-3">{role}</p>
        {title}
      </div>
      {aside && (
        <div className="ml-auto flex min-w-0 flex-col items-end gap-2 max-lg:hidden">{aside}</div>
      )}
    </header>
  );
}

// The head while the screen loads.
export function ScreenHeadSkeleton() {
  return (
    <div className="flex items-center gap-5 max-sm:gap-4" aria-hidden="true">
      <div className="skeleton h-[108px] w-[192px] shrink-0 rounded-panel max-sm:h-[72px] max-sm:w-[128px]" />
      <div className="flex flex-col gap-2">
        <div className="skeleton h-4 w-20 rounded-control" />
        <div className="skeleton h-7 w-56 rounded-control max-sm:w-40" />
      </div>
    </div>
  );
}

const MARK = {
  brand: "bg-brand-tint text-brand",
  sheltered: "bg-sheltered-tint text-sheltered",
};

// The snow crystal marker used for points on the home page.
export function SnowMark({
  on = true,
  tone = "brand",
}: {
  on?: boolean;
  tone?: keyof typeof MARK;
}) {
  return (
    <span
      aria-hidden="true"
      className={`mt-px grid size-6 shrink-0 place-items-center rounded-full transition-[background-color,color,box-shadow,rotate,scale] duration-500 ease-out ${
        on
          ? `rotate-[60deg] ${MARK[tone]} shadow-[var(--highlight),0_0_0_1px_var(--line),0_0_12px_-2px_var(--glow)]`
          : "scale-90 text-line-strong"
      }`}
    >
      <Snowflake size={18} />
    </span>
  );
}

export function SnowPoint({ on = true, children }: { on?: boolean; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <SnowMark on={on} />
      <span className="type-body-sm text-text">{children}</span>
    </li>
  );
}

// An empty state that explains itself with a drawing.
export function SceneEmpty({
  scene,
  title,
  children,
  points,
  fill,
}: {
  scene: SceneId;
  title: ReactNode;
  children: ReactNode;
  points?: ReactNode[];
  // Take the rest of the screen, with a larger drawing.
  fill?: boolean;
}) {
  // Filling a screen: the drawing sits on top with the words centred under it.
  if (fill)
    return (
      <div
        className={`${PANEL} flex flex-1 flex-col items-center justify-center gap-7 px-6 py-10 text-center max-lg:justify-start max-sm:gap-5 max-sm:px-4 max-sm:py-5`}
      >
        <div className={`${TILE} aspect-[16/9] w-[min(400px,100%)]`}>
          <Scene id={scene} />
        </div>
        <div className="min-w-0">
          <h2 className="type-title text-balance">{title}</h2>
          <p className="type-body-sm mx-auto mt-2 max-w-[46ch] text-text-2">{children}</p>
        </div>
        {points && (
          <ol className="grid w-full max-w-[760px] gap-3 text-left sm:grid-cols-3">
            {points.map((p, i) => (
              <li
                key={i}
                className="type-body-sm flex items-start gap-3 rounded-tile bg-surface-sunken px-4 py-3 text-text shadow-[0_0_0_1px_var(--line)]"
              >
                <span className="type-mono mt-px text-[12px] text-brand tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0">{p}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    );
  return (
    <div
      className={`${PANEL} flex items-center gap-8 p-6 max-lg:flex-col max-lg:items-stretch max-lg:gap-5 max-sm:p-4`}
    >
      <div
        className={`${TILE} h-[180px] w-[320px] max-lg:aspect-[16/9] max-lg:h-auto max-lg:w-full`}
      >
        <Scene id={scene} />
      </div>
      <div className="min-w-0">
        <h2 className="type-title text-balance">{title}</h2>
        <p className="type-body-sm mt-2 max-w-[46ch] text-text-2">{children}</p>
        {points && (
          <ul className="mt-5 flex flex-col gap-3">
            {points.map((p, i) => (
              <SnowPoint key={i}>{p}</SnowPoint>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// How full a shelter is, drawn from numbers already on the screen.
export function FillBar({
  value,
  of,
  tone = "bg-brand",
}: {
  value: number;
  of: number;
  tone?: string;
}) {
  const pct = of > 0 ? Math.min(100, Math.max(0, (value / of) * 100)) : 0;
  return (
    <div
      aria-hidden="true"
      className="h-2 overflow-hidden rounded-full bg-surface-sunken shadow-[0_0_0_1px_var(--line)]"
    >
      <div
        className={`h-full rounded-full transition-[width] duration-[240ms] ease-basera ${tone}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

// The countdown with the time large, for the caretaker. It turns escalated
// under a minute and screen readers hear it at 5 minutes, 1 minute and zero.
export function BigCountdown({ deadline, label }: { deadline: string; label: Words }) {
  const lang = useLang();
  const said = label[lang];
  const end = new Date(deadline).getTime();
  const [left, setLeft] = useState<number | null>(null);
  const [spoken, setSpoken] = useState("");
  useEffect(() => {
    const tick = () => {
      const ms = end - Date.now();
      setLeft(ms);
      const s = Math.ceil(ms / 1000);
      if (s === 300) setSpoken(lang === "hi" ? `${said} 5 मिनट` : `${said} 5 minutes`);
      if (s === 60) setSpoken(lang === "hi" ? `${said} 1 मिनट` : `${said} 1 minute`);
      if (s === 0) setSpoken(lang === "hi" ? `${said} अभी` : `${said} now`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [end, said, lang]);
  const urgent = left !== null && left < 60_000;
  return (
    <span className="flex flex-col items-end" data-testid="countdown">
      <span className="type-caption text-text-2">
        <T en={label.en} hi={label.hi} />
      </span>
      <span className={`num-lg ${urgent ? "text-escalated" : "text-text"}`}>
        {left === null ? "--:--" : mmss(left)}
      </span>
      <span className="sr-only" aria-live="polite">
        {spoken}
      </span>
    </span>
  );
}

// One sentence for 4 seconds. It can be lifted clear of a bottom sheet.
export function FieldToast({
  message,
  state,
  onDone,
  className = "",
}: {
  message: ReactNode | null;
  state: Display;
  onDone: () => void;
  className?: string;
}) {
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(onDone, 4000);
    return () => clearTimeout(id);
  }, [message, onDone]);
  if (!message) return null;
  return (
    <div
      role="status"
      className={`type-body-sm row-in fixed bottom-4 left-4 z-50 flex w-[360px] max-w-[calc(100vw-32px)] items-center gap-2 rounded-control bg-surface p-3 shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-md)] ${className}`}
    >
      <StateGlyph state={state} />
      <span>{message}</span>
    </div>
  );
}

const PHONE = "(max-width: 639px)";
const watch = (cb: () => void) => {
  const m = window.matchMedia(PHONE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

// True on a phone width screen, so the step trail can stand upright there.
export function usePhone() {
  return useSyncExternalStore(
    watch,
    () => window.matchMedia(PHONE).matches,
    () => false,
  );
}
