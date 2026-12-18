import type { ReactNode } from "react";
import Link from "next/link";
import { Mark } from "./Mark";
import { LiveClock } from "./LiveClock";
import { LangToggle } from "./LangToggle";
import { ThemeToggle } from "./ThemeToggle";
import { shortDate } from "@/lib/api";
import { SHELL } from "./Page";
import { Icon } from "./icons/Icon";
import { DashMenu, DashSide } from "./dash/DashNav";

// The bar on every working screen: who you are, which night, and the clock.
export function TopBar({
  night,
  role,
  centre,
  path,
}: {
  night?: string;
  role?: ReactNode;
  centre?: ReactNode;
  wide?: boolean;
  // A skeleton passes the page being opened, so its menu shows at once.
  path?: string;
}) {
  return (
    <>
      {/* Team screens carry a side menu, which also holds the logo on a wide screen. */}
      <DashSide path={path} />
      <header className="sticky top-0 z-30 h-14 border-b border-line bg-bg/80 backdrop-blur-md">
        <div data-topbar className={`flex h-full items-center gap-4 max-sm:gap-2 ${SHELL}`}>
          <DashMenu />
          <Link
            href="/"
            aria-label="Basera home"
            data-topbar-brand
            className="flex items-center gap-2 rounded-control"
          >
            <Mark size={22} />
            <span className="font-display text-[17px] leading-none font-[600] tracking-[-0.03em] max-[400px]:hidden">
              basera
            </span>
          </Link>
          {role && (
            <Link
              href="/signin"
              title="Switch role"
              data-topbar-brand
              className="type-label inline-flex h-8 items-center gap-1.5 rounded-control border border-line bg-surface pr-2 pl-3 whitespace-nowrap text-text shadow-xs transition-colors duration-150 hover:border-line-strong"
            >
              {role}
              <Icon name="chevron-down" size={16} className="text-text-3" />
            </Link>
          )}
          <span className="type-mono whitespace-nowrap text-text-2 max-[560px]:hidden">
            {night ? shortDate(night) : ""}
          </span>
          {centre && <span className="mx-auto hidden min-w-0 truncate lg:block">{centre}</span>}
          <span className="ml-auto flex items-center gap-2">
            <span className="max-[460px]:hidden">
              <LiveClock />
            </span>
            <LangToggle />
            <ThemeToggle />
          </span>
        </div>
      </header>
    </>
  );
}
