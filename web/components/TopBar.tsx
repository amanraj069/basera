import type { ReactNode } from "react";
import Link from "next/link";
import { Mark } from "./Mark";
import { LiveClock } from "./LiveClock";
import { LangToggle } from "./LangToggle";
import { ThemeToggle } from "./ThemeToggle";
import { shortDate } from "@/lib/api";
import { CONTAINER } from "./Page";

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
    <header className="sticky top-0 z-30 h-14 border-b border-line bg-bg/80 backdrop-blur-md">
      <div className={`flex h-full items-center gap-4 ${wide ? "px-6 max-sm:px-4" : CONTAINER}`}>
        <Link href="/" aria-label="Basera home" className="flex items-center gap-2 rounded-control">
          <Mark />
          <span className="font-display text-[19px] leading-none font-[600] tracking-[-0.04em] max-[400px]:hidden">
            basera
          </span>
        </Link>
        {role && (
          <span className="type-body-sm rounded-control border border-line bg-surface px-2 py-0.5 font-[500] whitespace-nowrap text-text-2 shadow-xs">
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
