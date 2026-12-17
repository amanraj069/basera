import type { ReactNode } from "react";
import Link from "next/link";
import { Mark } from "./Mark";
import { LiveClock } from "./LiveClock";
import { shortDate } from "@/lib/api";

export function TopBar({
  night,
  role,
  centre,
  wide = false,
}: {
  night?: string;
  role?: string;
  centre?: ReactNode;
  wide?: boolean;
}) {
  return (
    <header className="h-14 border-b border-line bg-surface">
      <div className={`mx-auto flex h-full items-center gap-4 px-4 ${wide ? "" : "max-w-[560px]"}`}>
        <Link href="/" className="flex items-center gap-2 rounded-control">
          <Mark />
          <span className="font-display text-[20px] leading-none font-[700] tracking-[-0.02em]">
            basera
          </span>
        </Link>
        <span className="type-mono whitespace-nowrap text-text-2 max-[440px]:hidden">
          {night ? shortDate(night) : ""}
        </span>
        {centre && <span className="mx-auto hidden min-w-0 truncate lg:block">{centre}</span>}
        <span className="ml-auto flex items-center gap-3">
          <LiveClock />
          {role && <span className="type-body-sm text-text-2">{role}</span>}
        </span>
      </div>
    </header>
  );
}
