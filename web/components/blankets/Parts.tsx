"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  itemWords,
  type BoardBundle,
  type BoardNeed,
  type BundleStatus,
  type Item,
} from "@/lib/blankets";
import type { Words } from "@/lib/lang";
import { DataTag } from "@/components/DataTag";
import { Icon } from "@/components/icons/Icon";
import { T, W } from "@/components/T";

// A raised surface, the same recipe as the other pages.
export const PANEL =
  "rounded-panel bg-surface shadow-[var(--highlight),0_0_0_1px_var(--line),var(--sh-xs),0_4px_12px_-6px_rgba(16,42,68,0.08)]";

// Marks seeded stock as SIMULATED on every Blanket Run screen. Like the other
// data tags it stays in the markup for screen readers and is not drawn.
export function StockBanner() {
  return (
    <div role="note" data-testid="demo-banner" className="sr-only">
      <T
        en={
          <>
            <span>Simulated stock.</span> Collection points and starting bundles are SIMULATED.
            Shelter asks are set by caretakers.
          </>
        }
        hi={
          <>
            <span>सिम्युलेटेड स्टॉक।</span> संग्रह केंद्र और शुरुआती बंडल सिम्युलेटेड हैं। रैन बसेरों की माँग देखभालकर्ता दर्ज
            करते हैं।
          </>
        }
      />
    </div>
  );
}

// A small drawing of the item: a folded blanket or a jacket.
export function ItemGlyph({ item, size = 28 }: { item: Item; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      stroke="var(--text)"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      {item === "blanket" ? (
        <>
          <rect x="4" y="6" width="19" height="7" rx="3.5" fill="var(--surface)" />
          <rect x="3" y="14" width="22" height="8" rx="4" fill="var(--brand-tint)" />
          <path d="M19 14v8M16 6v7" stroke="var(--brand)" />
        </>
      ) : (
        <>
          <path d="M9 6 5 9l-1.5 11 3.5.6L8 13" fill="var(--brand)" />
          <path d="M19 6l4 3 1.5 11-3.5.6L20 13" fill="var(--brand)" />
          <path d="M9 6q5-2.5 10 0l1.5 4-.5 13H8L7.5 10Z" fill="var(--brand)" />
          <path d="M14 9v14M8 17h12" stroke="var(--surface)" opacity="0.7" />
          <path d="M11 5.6q3-1.6 6 0L14 9Z" fill="var(--surface)" />
        </>
      )}
    </svg>
  );
}

// "10 blankets" with the number in tabular figures.
export function Amount({ item, n }: { item: Item; n: number }) {
  return (
    <>
      <span className="tabular-nums">{n}</span> <W w={itemWords(item, n)} />
    </>
  );
}

const STATUS: Record<BundleStatus, Words> = {
  AVAILABLE: { en: "Waiting", hi: "इंतज़ार में" },
  CLAIMED: { en: "Claimed", hi: "लिया गया" },
  PICKED_UP: { en: "On the way", hi: "रास्ते में" },
  RETURNING: { en: "Coming back", hi: "वापस आ रहा है" },
  DELIVERED: { en: "Delivered", hi: "पहुँच गया" },
  MISSING: { en: "Not found", hi: "नहीं मिला" },
};
const DOT: Record<BundleStatus, string> = {
  AVAILABLE: "bg-text-3",
  CLAIMED: "bg-waiting",
  PICKED_UP: "bg-waiting",
  RETURNING: "bg-refused",
  DELIVERED: "bg-sheltered",
  MISSING: "bg-escalated",
};

// A bundle's state as words with a dot. Colour is never the only signal.
export function StatusWord({ status }: { status: BundleStatus }) {
  return (
    <span className="type-caption inline-flex items-center gap-1.5 whitespace-nowrap text-text-2">
      <span className={`size-1.5 rounded-full ${DOT[status]}`} aria-hidden="true" />
      <W w={STATUS[status]} />
    </span>
  );
}

// One bundle at a collection point: the item, how many and where it stands.
export function BundleRow({ bundle, action }: { bundle: BoardBundle; action?: ReactNode }) {
  return (
    <li
      className="flex min-h-[52px] items-center gap-3 border-t border-line px-5 py-2 max-sm:px-4"
      data-testid="bundle"
      data-status={bundle.status}
    >
      <ItemGlyph item={bundle.item} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="type-body-sm font-[500]">
          <Amount item={bundle.item} n={bundle.size} />
          <DataTag
            tag={bundle.tag}
            source={
              bundle.tag === "LIVE"
                ? { en: "Left by a donor tonight", hi: "आज रात एक दाता ने छोड़ा" }
                : { en: "Seeded stock for the demo", hi: "डेमो के लिए डाला गया स्टॉक" }
            }
          />
        </span>
        {bundle.dropName && (
          <span className="type-caption truncate text-text-3">
            <T en={`To ${bundle.dropName}`} hi={`${bundle.dropName} की ओर`} />
          </span>
        )}
      </span>
      {action ?? <StatusWord status={bundle.status} />}
    </li>
  );
}

// What one shelter asked for, what has reached it and what is on the way.
export function NeedBar({ need }: { need: BoardNeed }) {
  const of = Math.max(need.asked, need.received + need.onTheWay, 1);
  const left = Math.max(0, need.asked - need.received - need.onTheWay);
  const cls = "flex flex-col gap-2.5 px-5 pt-4 pb-2.5 max-sm:px-4 max-sm:pt-3.5 max-sm:pb-2";
  const inner = (
    <>
      <div className="flex items-center gap-3">
        <ItemGlyph item={need.item} />
        <span className="type-body-sm min-w-0 flex-1 truncate font-[500]">{need.name}</span>
        <span className="type-body-sm whitespace-nowrap text-text-2">
          <span className="text-text tabular-nums">{need.received}</span> <T en="of" hi="/" />{" "}
          <Amount item={need.item} n={need.asked} />
          <DataTag
            tag="LIVE"
            source={{
              en: "Asked for by the caretaker tonight, counted from delivered bundles",
              hi: "आज रात देखभालकर्ता ने माँगा, पहुँचे बंडलों से गिना गया",
            }}
          />
        </span>
      </div>
      <div
        aria-hidden="true"
        className="flex h-2 overflow-hidden rounded-full bg-surface-sunken shadow-[0_0_0_1px_var(--line)] transition-colors duration-150 group-hover:bg-surface group-hover:shadow-[0_0_0_1px_var(--line-strong)]"
      >
        <div
          className="h-full bg-sheltered transition-[width] duration-[240ms] ease-basera"
          style={{ width: `${(need.received / of) * 100}%` }}
        />
        <div
          className="h-full bg-waiting/50 transition-[width] duration-[240ms] ease-basera"
          style={{ width: `${(need.onTheWay / of) * 100}%` }}
        />
      </div>
      {/* Room on the right for the map link, which sits on this line. */}
      <p className="type-caption flex min-h-8 items-center pr-28 text-text-3">
        {left === 0 && need.onTheWay === 0 ? (
          <T en="Has all it asked for" hi="जितना माँगा था, मिल गया" />
        ) : (
          <T
            en={
              <>
                <span className="tabular-nums">{need.onTheWay}</span> on the way,{" "}
                <span className="tabular-nums">{left}</span> still needed
              </>
            }
            hi={
              <>
                <span className="tabular-nums">{need.onTheWay}</span> रास्ते में,{" "}
                <span className="tabular-nums">{left}</span> और चाहिए
              </>
            }
          />
        )}
      </p>
    </>
  );
  // A shelter that still needs something opens the give page, with its item
  // and its nearest collection point already picked.
  return (
    <li className="relative border-t border-line first:border-t-0">
      {left > 0 && need.point ? (
        <Link
          href={`/blankets/give?item=${need.item}&point=${need.point}&for=${need.code}`}
          data-testid="need-link"
          className={`${cls} group transition-colors duration-150 hover:bg-brand-tint/45 focus-visible:bg-brand-tint/45`}
        >
          {inner}
        </Link>
      ) : (
        <div className={cls}>{inner}</div>
      )}
      {/* Opens the shelter in a maps app, for someone who would rather walk
          in and hand it over. It sits above the row link, in its corner. */}
      {typeof need.lat === "number" && typeof need.lng === "number" && (
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${need.lat},${need.lng}`}
          target="_blank"
          rel="noreferrer"
          data-testid="need-map"
          className="type-caption absolute right-3 bottom-2.5 inline-flex h-8 items-center gap-1.5 rounded-control px-2 text-brand transition-colors duration-150 hover:bg-brand-tint hover:text-brand-hover max-sm:right-2 max-sm:bottom-2"
        >
          <Icon name="pin-rounded" size={16} />
          <T en="See on map" hi="नक्शे पर देखें" />
          <span className="sr-only">, {need.name}</span>
        </a>
      )}
    </li>
  );
}

const STEP =
  "grid w-12 place-items-center text-text-2 transition-[background-color,color,transform] duration-150 hover:bg-[color-mix(in_srgb,var(--text)_6%,transparent)] hover:text-text focus-visible:outline-offset-[-2px] active:scale-[0.94] disabled:pointer-events-none disabled:opacity-40";

// A joined minus, number, plus control with thumb sized halves.
export function Count({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
  disabled = false,
  testid,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (n: number) => void;
  label: Words;
  disabled?: boolean;
  testid?: string;
}) {
  return (
    <div className="inline-flex h-12 items-stretch overflow-hidden rounded-control bg-surface shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-xs)]">
      <button
        type="button"
        aria-label={`${label.en}, fewer`}
        onClick={() => onChange(Math.max(min, value - step))}
        disabled={disabled || value <= min}
        className={STEP}
      >
        <Icon name="minus" size={20} />
      </button>
      <output
        aria-live="polite"
        aria-label={label.en}
        data-testid={testid}
        className="type-heading grid w-14 place-items-center border-x border-line tabular-nums"
      >
        {value}
      </output>
      <button
        type="button"
        aria-label={`${label.en}, more`}
        onClick={() => onChange(Math.min(max, value + step))}
        disabled={disabled || value >= max}
        className={STEP}
      >
        <Icon name="plus" size={20} />
      </button>
    </div>
  );
}

// Three steps a bundle goes through, with the current one marked.
export function Trail({ at, steps }: { at: number; steps: Words[] }) {
  return (
    <ol className="flex items-start">
      {steps.map((s, i) => {
        const done = i < at;
        const now = i === at;
        return (
          <li
            key={s.en}
            aria-current={now ? "step" : undefined}
            className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center"
          >
            <span className="flex w-full items-center">
              <span
                className={`h-px flex-1 ${i === 0 ? "" : done || now ? "bg-brand" : "bg-line"}`}
              />
              <span
                className={`grid size-7 shrink-0 place-items-center rounded-full ${
                  done
                    ? "bg-brand text-on-primary"
                    : now
                      ? "bg-brand-tint text-brand shadow-[0_0_0_1.5px_var(--brand)]"
                      : "bg-surface-sunken text-text-3 shadow-[0_0_0_1px_var(--line)]"
                }`}
              >
                {done ? (
                  <Icon name="check" size={16} />
                ) : (
                  <span className="type-caption font-[600] tabular-nums">{i + 1}</span>
                )}
              </span>
              <span
                className={`h-px flex-1 ${i === steps.length - 1 ? "" : done ? "bg-brand" : "bg-line"}`}
              />
            </span>
            <span className={`type-caption ${now ? "font-[500] text-text" : "text-text-3"}`}>
              <W w={s} />
            </span>
          </li>
        );
      })}
    </ol>
  );
}
