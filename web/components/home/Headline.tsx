"use client";

import { motion, useReducedMotion } from "motion/react";

const LINES = {
  en: ["Find the free bed", "before the cold finds them."],
  hi: ["खाली बिस्तर ढूँढिए,", "ठंड के पहुँचने से पहले।"],
};

// The hero line, light and large, each line rising in on load.
export function Headline() {
  const still = useReducedMotion();
  return (
    <h1 className="mx-auto max-w-[16ch] text-[clamp(40px,6.4vw,80px)] leading-[1.04] font-[300] tracking-[-0.045em] text-on-frame">
      <span className="t-fixed w-full">
        {(["en", "hi"] as const).map((l) => (
          <span
            key={l}
            data-l={l}
            lang={l === "hi" ? "hi" : undefined}
            className={l === "hi" ? "leading-[1.25]" : undefined}
          >
            {LINES[l].map((line, i) => (
              <motion.span
                key={line}
                className="block"
                initial={still ? false : { opacity: 0, y: 18, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.8, delay: 0.08 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}
              >
                {line}{" "}
              </motion.span>
            ))}
          </span>
        ))}
      </span>
    </h1>
  );
}
