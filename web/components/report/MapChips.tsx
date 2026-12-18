import { Spinner } from "@/components/Buttons";
import { T } from "@/components/T";

// The small raised chip that floats over the map.
export const MAP_CHIP =
  "type-caption inline-flex min-h-9 items-center gap-1.5 rounded-control bg-surface/90 px-2.5 text-text-2 shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-xs)] backdrop-blur-md";

// One height for the map, its skeleton and its error box.
// The map grows with the window, so the form reaches the bottom of the screen.
export const MAP_HEIGHT = "min-h-[300px] flex-1 max-sm:min-h-[240px]";

// Sits in the middle of the map area until the tiles arrive.
export function MapLoadingChip() {
  return (
    <span className="type-caption pointer-events-none absolute top-1/2 left-1/2 inline-flex h-7 -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-control bg-surface px-2 whitespace-nowrap text-text-2 shadow-[0_0_0_1px_var(--line)]">
      <Spinner />
      <T en="Loading the map" hi="नक्शा लोड हो रहा है" />
    </span>
  );
}
