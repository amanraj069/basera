"use client";

import { useLang } from "@/lib/lang";
import { Sheet } from "./Sheet";
import { T } from "./T";

// Basera shows the number. It never calls for the crew.
export function MedicalHandoff({ open, onClose }: { open: boolean; onClose: () => void }) {
  const lang = useLang();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      label={lang === "hi" ? "मेडिकल मदद" : "Medical handoff"}
      full
    >
      <div
        className="mx-auto flex w-full max-w-[420px] flex-col gap-6 pt-10"
        data-testid="medical-handoff"
      >
        <a
          href="tel:112"
          className="flex min-h-[72px] items-center rounded-control bg-escalated px-4 text-[19px] font-[600] text-on-state shadow-[var(--highlight),var(--sh-xs)]"
        >
          <T en="Call 112" hi="112 पर कॉल करें" />
        </a>
        <p>
          <T
            en="This stop leaves the shelter run and is logged as a medical handoff."
            hi="यह स्टॉप आश्रय रन से बाहर हो गया है और मेडिकल मदद के रूप में दर्ज है।"
          />
        </p>
        <button
          type="button"
          onClick={onClose}
          className="type-body-sm min-h-11 self-start rounded-control text-text-2 underline underline-offset-4"
        >
          <T en="Back to the run" hi="रन पर वापस" />
        </button>
      </div>
    </Sheet>
  );
}
