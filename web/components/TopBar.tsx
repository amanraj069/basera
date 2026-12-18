import type { ReactNode } from "react";
import Link from "next/link";
import { Mark } from "./Mark";
import { LiveClock } from "./LiveClock";
import { LangToggle } from "./LangToggle";
import { ThemeToggle } from "./ThemeToggle";
import { shortDate } from "@/lib/api";

// The bar on every working screen: who you are, which night, and the clock.
export function TopBar({
  night,
  role,
  centre,
  wide = false,
}: {
  night?: string;
  role?: ReactNode;
  centre?: ReactNode;
  wide?: boolean;
}) {
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-line bg-surface/95 backdrop-blur-[6px]">
      <div className={`mx-auto flex h-full items-center gap-4 px-4 ${wide ? "" : "max-w-[640px]"}`}>
        <Link href="/" aria-label="Basera home" className="flex items-center gap-2 rounded-control">
          <Mark />
          <span className="font-display text-[21px] leading-none font-[600] tracking-[-0.035em] max-[400px]:hidden">
            basera
          </span>
        </Link>
        {role && (
          <span className="type-body-sm rounded-tag bg-panel px-2 py-1 font-[500] whitespace-nowrap text-text-2">
            {role}
          </span>
        )}
        <span className="type-mono whitespace-nowrap text-text-2 max-[560px]:hidden">
          {night ? shortDate(night) : ""}
        </span>
        {centre && <span className="mx-auto hidden min-w-0 truncate lg:block">{centre}</span>}
        <span className="ml-auto flex items-center gap-2">
          <LiveClock />
          <LangToggle />
          <ThemeToggle />
        </span>
      </div>
    </header>
  );
}
