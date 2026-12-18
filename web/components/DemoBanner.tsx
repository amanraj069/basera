import { T } from "./T";

// Runs across any screen that shows simulated data.
export function DemoBanner() {
  return (
    <div
      role="note"
      className="type-body-sm flex min-h-8 items-center justify-center border-b border-frame-line bg-frame px-4 py-1.5 text-center text-on-frame-2"
      data-testid="demo-banner"
    >
      <T
        en={
          <>
            <span className="font-[500] text-on-ink">Simulated night.</span> Waits are shortened to
            seconds. People and reports are SIMULATED.
          </>
        }
        hi={
          <>
            <span className="font-[500] text-on-ink">सिम्युलेटेड रात।</span> इंतज़ार सेकंडों में छोटा किया गया
            है। लोग और सूचनाएँ SIMULATED हैं।
          </>
        }
      />
    </div>
  );
}
