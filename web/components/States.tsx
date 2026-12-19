import type { ReactNode } from "react";
import { Icon, type IconName } from "./icons/Icon";
import { T } from "./T";

// What will appear here and when.
export function EmptyState({
  children,
  action,
  icon = "night",
}: {
  children: ReactNode;
  action?: ReactNode;
  icon?: IconName;
}) {
  return (
    <div className="card flex flex-col items-center gap-4 px-6 py-10 text-center">
      <span className="grid size-20 place-items-center rounded-full bg-surface-sunken text-text-3">
        <Icon name={icon} size={48} />
      </span>
      <p className="type-body-sm max-w-[34em] text-text-2">{children}</p>
      {action}
    </div>
  );
}

// What failed and what Basera did instead. Neutral, never a red slab.
export function ErrorState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div role="alert" className="card flex items-start gap-3 p-5">
      <Icon name="info" size={16} className="mt-[3px] text-text-2" />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
        <p className="type-body-sm text-text">{children}</p>
        {action}
      </div>
    </div>
  );
}

// Grey block shaped like the content it stands for.
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`skeleton rounded-control ${className}`} />;
}

// Shown when a live screen has data on it but the last refresh failed, so
// nobody reads stale numbers as current. It goes away on the next good load.
export function StaleNote({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p
      role="status"
      data-testid="stale-note"
      className="type-caption fixed right-4 bottom-4 z-40 flex items-center gap-2 rounded-control border border-line-strong bg-surface px-3 py-2 text-text shadow-md max-sm:right-3 max-sm:bottom-3 dark:shadow-none"
    >
      <Icon name="info" size={16} className="text-text-2" />
      <T en="Not updating. Trying again." hi="अपडेट नहीं हो रहा। फिर कोशिश जारी है।" />
    </p>
  );
}
