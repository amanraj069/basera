import { T } from "./T";

// Marks any screen that shows simulated data as SIMULATED. Like the other
// data tags it stays in the markup for screen readers and is not drawn.
export function DemoBanner() {
  return (
    <div role="note" className="sr-only" data-testid="demo-banner">
      <T
        en={
          <>
            <span>Simulated night.</span> Waits are shortened to seconds. People and reports are
            SIMULATED.
          </>
        }
        hi={
          <>
            <span>सिम्युलेटेड रात।</span> इंतज़ार सेकंडों में छोटा किया गया है। लोग और सूचनाएँ सिम्युलेटेड हैं।
          </>
        }
      />
    </div>
  );
}
