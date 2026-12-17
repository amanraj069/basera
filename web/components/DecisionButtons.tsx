"use client";

import type { ReactNode } from "react";

const big =
  "flex min-h-[72px] w-full flex-col items-start justify-center rounded-control px-4 text-left transition-colors duration-[120ms] ease-basera disabled:cursor-not-allowed disabled:opacity-60";

function Lines({ hi, en }: { hi: string; en: string }) {
  return (
    <>
      <span lang="hi" className="type-heading">
        {hi}
      </span>
      <span className="type-body-sm">{en}</span>
    </>
  );
}

type Btn = { onClick: () => void; disabled?: boolean };

// Crew at a stop: Picked up is the common answer, so it carries the weight.
export function CrewDecisions({
  pickedUp,
  refused,
  doctor,
}: {
  pickedUp: Btn;
  refused: Btn;
  doctor: Btn;
}) {
  return (
    <div className="flex flex-col gap-3" data-testid="crew-decisions">
      <button
        type="button"
        className={`${big} bg-ember text-on-ember hover:bg-ember-hover`}
        {...pickedUp}
      >
        <Lines hi="गाड़ी में बैठाया" en="Picked up" />
      </button>
      <button
        type="button"
        className={`${big} border border-line-strong bg-surface text-text hover:bg-surface-sunken`}
        {...refused}
      >
        <Lines hi="मना किया, कंबल दिया" en="Refused, blanket given" />
      </button>
      <button
        type="button"
        className={`${big} border border-line-strong bg-surface text-escalated hover:bg-surface-sunken`}
        {...doctor}
      >
        <Lines hi="डॉक्टर चाहिए" en="Needs a doctor" />
      </button>
    </div>
  );
}

// Caretaker: Bed given in the sheltered colour, Not arrived as a text button.
export function CaretakerDecisions({ bedGiven, notArrived }: { bedGiven: Btn; notArrived: Btn }) {
  return (
    <div className="flex flex-col gap-3" data-testid="caretaker-decisions">
      <button
        type="button"
        className={`${big} bg-sheltered text-on-ember hover:opacity-90`}
        {...bedGiven}
      >
        <Lines hi="बिस्तर दिया" en="Bed given" />
      </button>
      <button
        type="button"
        className="flex min-h-11 flex-col items-start rounded-control px-1 text-left text-text-2 underline underline-offset-4 hover:text-text disabled:opacity-60"
        {...notArrived}
      >
        <span lang="hi">नहीं पहुँचे</span>
        <span className="type-body-sm">Not arrived</span>
      </button>
    </div>
  );
}

export function BigPrimary({
  hi,
  en,
  ...b
}: Btn & { hi: string; en: string; children?: ReactNode }) {
  return (
    <button type="button" className={`${big} bg-ember text-on-ember hover:bg-ember-hover`} {...b}>
      <Lines hi={hi} en={en} />
    </button>
  );
}
