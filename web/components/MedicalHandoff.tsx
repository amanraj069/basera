"use client";

import { Sheet } from "./Sheet";

// Basera shows the number. It never calls for the crew.
export function MedicalHandoff({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} label="Medical handoff" full>
      <div className="flex flex-col gap-6 pt-10" data-testid="medical-handoff">
        <a
          href="tel:112"
          className="flex min-h-[72px] flex-col justify-center rounded-control bg-escalated px-4 text-on-ember"
        >
          <span lang="hi" className="type-heading">
            112 पर कॉल करें
          </span>
          <span className="type-body">Call 112</span>
        </a>
        <p className="flex flex-col">
          <span lang="hi">यह स्टॉप शेल्टर रन से बाहर हो गया है और मेडिकल हैंडऑफ़ के रूप में दर्ज है।</span>
          <span className="type-body-sm text-text-2">
            This stop leaves the shelter run and is logged as a medical handoff.
          </span>
        </p>
        <button
          type="button"
          onClick={onClose}
          className="type-body-sm min-h-11 self-start rounded-control text-text-2 underline underline-offset-4"
        >
          Back to the run
        </button>
      </div>
    </Sheet>
  );
}
