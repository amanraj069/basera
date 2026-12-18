"use client";

import type { ReactNode } from "react";
import { Spinner } from "./Buttons";
import { T } from "./T";

const big =
  "flex min-h-[64px] w-full items-center justify-start gap-3 rounded-control px-4 text-left transition-[transform,background-color] duration-150 ease-basera active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60";
const primary =
  "bg-primary text-on-primary shadow-[var(--highlight),var(--sh-xs)] hover:bg-primary-hover";
const plain =
  "bg-surface text-text shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-xs)] hover:bg-panel";

function Lines({ hi, en, small = false }: { hi: string; en: string; small?: boolean }) {
  return (
    <span
      className={
        small ? "text-[16px] leading-[22px] font-[600]" : "text-[19px] leading-[26px] font-[600]"
      }
    >
      <T en={en} hi={hi} />
    </span>
  );
}

// The spinner inside the control that was pressed.
function Wait({ on }: { on: boolean }) {
  if (!on) return null;
  return (
    <span className="ml-auto shrink-0">
      <Spinner />
    </span>
  );
}

type Btn = { onClick: () => void; disabled?: boolean };

// Crew at a stop: Picked up is the common answer, so it carries the weight.
export function CrewDecisions({
  pickedUp,
  refused,
  doctor,
  pending,
}: {
  pickedUp: Btn;
  refused: Btn;
  doctor: Btn;
  pending?: "picked_up" | "refused" | "medical" | null;
}) {
  return (
    <div className="grid grid-cols-2 gap-3" data-testid="crew-decisions">
      <button type="button" className={`${big} col-span-2 ${primary}`} {...pickedUp}>
        <Lines hi="गाड़ी में बैठाया" en="Picked up" />
        <Wait on={pending === "picked_up"} />
      </button>
      <button type="button" className={`${big} ${plain}`} {...refused}>
        <Lines small hi="मना किया, कंबल दिया" en="Refused, blanket given" />
        <Wait on={pending === "refused"} />
      </button>
      <button
        type="button"
        className={`${big} bg-escalated-tint text-escalated shadow-[0_0_0_1px_color-mix(in_srgb,var(--escalated)_30%,transparent)]`}
        {...doctor}
      >
        <Lines small hi="डॉक्टर चाहिए" en="Needs a doctor" />
        <Wait on={pending === "medical"} />
      </button>
    </div>
  );
}

// Caretaker: Bed given in the sheltered colour, Not arrived beside it.
export function CaretakerDecisions({
  bedGiven,
  notArrived,
  pending,
}: {
  bedGiven: Btn;
  notArrived: Btn;
  pending?: "bed_given" | "not_arrived" | null;
}) {
  return (
    <div className="flex flex-wrap items-stretch gap-3" data-testid="caretaker-decisions">
      <button
        type="button"
        className={`${big} w-auto flex-1 basis-[200px] bg-sheltered text-on-state shadow-[var(--highlight),var(--sh-xs)] sm:max-w-[320px]`}
        {...bedGiven}
      >
        <Lines hi="बिस्तर दिया" en="Bed given" />
        <Wait on={pending === "bed_given"} />
      </button>
      <button
        type="button"
        className={`type-button flex min-h-[64px] items-center gap-3 rounded-control px-5 text-left transition-[transform,background-color] duration-150 ease-basera active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 max-sm:w-full ${plain}`}
        {...notArrived}
      >
        <T en="Not arrived" hi="नहीं पहुँचे" />
        <Wait on={pending === "not_arrived"} />
      </button>
    </div>
  );
}

export function BigPrimary({
  hi,
  en,
  wait = false,
  className = "",
  ...b
}: Btn & { hi: string; en: string; wait?: boolean; className?: string; children?: ReactNode }) {
  return (
    <button type="button" className={`${big} ${primary} ${className}`} {...b}>
      <Lines hi={hi} en={en} />
      <Wait on={wait} />
    </button>
  );
}
