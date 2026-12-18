import type { ReactNode } from "react";
import { Icon, type IconName } from "./icons/Icon";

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
