import { T } from "./T";

// Runs across any screen that shows simulated data.
export function DemoBanner() {
  return (
    <div
      role="note"
      className="type-body-sm flex min-h-9 items-center justify-center bg-ink px-4 py-2 text-center text-on-ink-2"
      data-testid="demo-banner"
    >
      <T
        en={
          <>
            <span className="font-[500] text-on-ink">Demo night.</span> Waits are shortened to
            seconds. People and reports are SIMULATED.
          </>
        }
        hi={
          <>
            <span className="font-[500] text-on-ink">डेमो रात।</span> इंतज़ार सेकंडों में छोटा किया गया है।
            लोग और सूचनाएँ SIMULATED हैं।
          </>
        }
      />
    </div>
  );
}
