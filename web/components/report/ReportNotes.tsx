"use client";

import { motion, useReducedMotion } from "motion/react";
import { Snowflake } from "@/components/Snowflake";
import { T } from "@/components/T";
import { Vignette } from "@/components/home/Vignettes";

const NOTES = [
  {
    t: { en: "Only the crew sees the exact spot", hi: "सटीक जगह सिर्फ़ क्रू देखती है" },
    b: {
      en: "The exact pin goes to the one crew sent there. Your note and the photo are seen only by that crew and the night officer.",
      hi: "सटीक पिन सिर्फ़ वहाँ भेजी गई क्रू को जाता है। आपका नोट और फ़ोटो सिर्फ़ वही क्रू और रात के अधिकारी देखते हैं।",
    },
  },
  {
    t: { en: "Everyone else sees about 1 km", hi: "बाकी सबको लगभग 1 किमी" },
    b: {
      en: "Public screens round the spot to 2 decimals.",
      hi: "सार्वजनिक स्क्रीन जगह को 2 दशमलव तक गोल करती हैं।",
    },
  },
  {
    t: { en: "Gone in 48 hours", hi: "48 घंटे में मिट जाती है" },
    b: {
      en: "The report deletes itself. No names are asked for, and every face in a photo is covered before it is saved.",
      hi: "सूचना अपने आप मिट जाती है। नाम नहीं माँगे जाते, और फ़ोटो का हर चेहरा सेव होने से पहले ढक दिया जाता है।",
    },
  },
];

// What happens to a report, beside the form.
export function ReportNotes() {
  const still = useReducedMotion();
  return (
    <aside aria-labelledby="notes-label" className="card flex h-full flex-col gap-5 p-5">
      {/* The drawing takes what height the window can spare. */}
      <div className="h-[clamp(96px,calc(100dvh-620px),220px)] w-full shrink-0 overflow-hidden rounded-panel bg-brand-tint shadow-[var(--highlight),0_0_0_1px_var(--line)] max-lg:aspect-[16/9] max-lg:h-auto max-sm:hidden">
        <Vignette id="report" />
      </div>
      <div>
        <p className="type-label text-text-2">
          <T en="Private by design" hi="निजता पहले" />
        </p>
        <h2 id="notes-label" className="type-heading mt-1 text-balance">
          <T en="What happens to this report" hi="इस सूचना का क्या होता है" />
        </h2>
      </div>
      <ul className="flex flex-1 flex-col justify-evenly gap-4">
        {NOTES.map((n, i) => (
          <li key={n.t.en} className="flex items-start gap-3">
            {/* The snow crystal turns and lights up, one after the other. */}
            <motion.span
              aria-hidden="true"
              initial={still ? false : { scale: 0.9, rotate: 0, opacity: 0.35 }}
              animate={{ scale: 1, rotate: 60, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.15 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="mt-px grid size-6 shrink-0 place-items-center rounded-full bg-brand-tint text-brand shadow-[var(--highlight),0_0_0_1px_var(--line),0_0_12px_-2px_var(--glow)]"
            >
              <Snowflake size={18} />
            </motion.span>
            <span>
              <span className="type-body-sm block font-[600] text-text">
                <T en={n.t.en} hi={n.t.hi} />
              </span>
              <span className="type-body-sm block text-text-2">
                <T en={n.b.en} hi={n.b.hi} />
              </span>
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
