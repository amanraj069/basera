"use client";

import { motion, useReducedMotion } from "motion/react";
import { T } from "../T";

type Words = { en: string; hi: string };
export type FlowStep = { name: Words; what: Words; next: Words };

// The night's state machine as one line of steps. A token walks the line on
// a slow loop, the way a task token moves through the run.
export function Workflow({ steps, compact = false }: { steps: FlowStep[]; compact?: boolean }) {
  const still = useReducedMotion();
  return (
    <div className={`relative ${compact ? "" : "mt-12"}`}>
      <div
        aria-hidden="true"
        className="absolute top-[15px] right-[6%] left-[6%] h-px bg-frame-line max-lg:hidden"
      >
        {!still && (
          <motion.span
            className="absolute top-1/2 block size-2 -translate-y-1/2 rounded-full bg-[#bfe0f5] shadow-[0_0_12px_3px_rgba(140,192,224,0.55)]"
            animate={{ left: ["0%", "100%"], opacity: [0, 1, 1, 0] }}
            transition={{
              duration: 9,
              times: [0, 0.06, 0.94, 1],
              repeat: Infinity,
              ease: "linear",
            }}
          />
        )}
      </div>
      <ol className="grid grid-cols-8 gap-3 max-lg:grid-cols-4 max-sm:grid-cols-2">
        {steps.map((s, i) => (
          <motion.li
            key={s.name.en}
            className="relative flex flex-col items-center text-center"
            initial={still ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.45, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="type-mono relative flex size-[30px] items-center justify-center rounded-full border border-frame-line bg-frame text-[11px] text-on-frame-2">
              {String(i + 1).padStart(2, "0")}
            </span>
            <p className="type-body-sm mt-3 font-[600] text-on-frame">
              <T en={s.name.en} hi={s.name.hi} />
            </p>
            {!compact && (
              <>
                <p className="mt-1 text-[12.5px] leading-[18px] text-on-frame-2">
                  <T en={s.what.en} hi={s.what.hi} />
                </p>
                <p className="mt-2 rounded-[6px] border border-frame-line bg-[rgba(255,255,255,0.03)] px-2 py-1 text-[12px] leading-[16px] text-on-frame">
                  <T en={s.next.en} hi={s.next.hi} />
                </p>
              </>
            )}
          </motion.li>
        ))}
      </ol>
    </div>
  );
}
