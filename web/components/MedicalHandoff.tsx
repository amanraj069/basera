"use client";

import { useLang } from "@/lib/lang";
import { Icon } from "@/components/icons/Icon";
import { Sheet } from "./Sheet";
import { T } from "./T";

export type MedicalStatus = "saving" | "logged" | "failed";

// Basera shows the number. It never calls for the crew. The call button is
// there from the first moment. The line under it follows the save.
export function MedicalHandoff({
  status,
  onClose,
}: {
  status: MedicalStatus | null;
  onClose: () => void;
}) {
  const lang = useLang();
  return (
    <Sheet
      open={status !== null}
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
          <span className="mr-3 inline-flex">
            <Icon name="phone" size={24} />
          </span>
          <T en="Call 112" hi="112 पर कॉल करें" />
        </a>
        <p role="status" data-testid="medical-status" data-status={status ?? undefined}>
          {status === "failed" ? (
            <T
              en="The handoff did not save. Call 112 first. Then go back to the run and tap Needs a doctor again."
              hi="मेडिकल मदद दर्ज नहीं हुई। पहले 112 पर कॉल करें। फिर रन पर लौटकर डॉक्टर चाहिए दोबारा दबाएँ।"
            />
          ) : status === "logged" ? (
            <T
              en="This stop leaves the shelter run and is logged as a medical handoff."
              hi="यह स्टॉप आश्रय रन से बाहर हो गया है और मेडिकल मदद के रूप में दर्ज है।"
            />
          ) : (
            <T en="Saving the medical handoff." hi="मेडिकल मदद दर्ज हो रही है।" />
          )}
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
