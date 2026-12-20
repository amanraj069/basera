"use client";

import { useEffect, useState } from "react";
import { Spinner } from "@/components/Buttons";
import { Icon } from "@/components/icons/Icon";
import { T } from "@/components/T";

// What the server does with a photo, in order. One request does all three,
// so the first two rows move on a timer and the last holds until the answer.
const STEPS = [
  { en: "Sending the photo", hi: "फ़ोटो भेज रहे हैं" },
  { en: "Finding every face", hi: "हर चेहरा ढूँढ रहे हैं" },
  { en: "Covering faces and saving", hi: "चेहरे ढककर सहेज रहे हैं" },
];
const MOVE_AT = [900, 2400];

export function SendSteps() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timers = MOVE_AT.map((ms, i) => setTimeout(() => setAt(i + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <ol
      role="status"
      data-testid="send-steps"
      className="flex flex-col gap-2 rounded-control bg-surface-sunken p-3 shadow-[inset_0_0_0_1px_var(--line)]"
    >
      {STEPS.map((s, i) => (
        <li
          key={s.en}
          className={`type-body-sm flex items-center gap-2.5 transition-colors duration-200 ${
            i > at ? "text-text-3" : i === at ? "text-text" : "text-text-2"
          }`}
        >
          <span className="grid size-5 shrink-0 place-items-center">
            {i < at ? (
              <Icon name="check" size={16} />
            ) : i === at ? (
              <Spinner />
            ) : (
              <span className="size-1.5 rounded-full bg-line-strong" />
            )}
          </span>
          <T en={s.en} hi={s.hi} />
        </li>
      ))}
    </ol>
  );
}
