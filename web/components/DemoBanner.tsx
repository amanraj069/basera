import { T } from "./T";

// Runs across any screen that shows simulated data.
export function DemoBanner() {
  return (
    <div
      role="note"
      className="type-label flex min-h-8 items-center justify-center bg-primary px-4 py-1.5 text-center font-[400] text-on-primary/75"
      data-testid="demo-banner"
    >
      <T
        en={
          <>
            <span className="font-[500] text-on-primary">Simulated night.</span> Waits are shortened
            to seconds. People and reports are SIMULATED.
          </>
        }
        hi={
          <>
            <span className="font-[500] text-on-primary">सिम्युलेटेड रात।</span> इंतज़ार सेकंडों में छोटा किया
            गया है। लोग और सूचनाएँ सिम्युलेटेड हैं।
          </>
        }
      />
    </div>
  );
}
