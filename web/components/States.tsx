import type { ReactNode } from "react";

// What will appear here and when.
export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="type-body-sm flex flex-col gap-3 rounded-panel border border-line bg-surface p-4 text-text-2">
      <p>{children}</p>
      {action}
    </div>
  );
}

// What failed and what Basera did instead.
export function ErrorState({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="type-body-sm flex items-start gap-2 rounded-panel border border-line bg-surface p-4 text-text"
    >
      <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true" className="mt-1.5 shrink-0">
        <path d="M4 0 8 8H0z" fill="var(--escalated)" />
      </svg>
      <p>{children}</p>
    </div>
  );
}

// Grey block shaped like the content it stands for.
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`rounded-control bg-surface-sunken ${className}`} />;
}
