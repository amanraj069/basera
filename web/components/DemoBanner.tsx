// Runs across any screen that shows simulated data.
export function DemoBanner() {
  return (
    <div
      role="note"
      className="type-body-sm flex min-h-8 items-center bg-waiting-tint px-4 text-text"
      data-testid="demo-banner"
    >
      Demo night. Waits are shortened to seconds. People and reports are SIMULATED.
    </div>
  );
}
