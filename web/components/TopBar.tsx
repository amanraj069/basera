import type { ReactNode } from "react";
import Link from "next/link";
import { Mark } from "./Mark";
import { LiveClock } from "./LiveClock";
import { LangToggle } from "./LangToggle";
import { ThemeToggle } from "./ThemeToggle";
import { shortDate } from "@/lib/api";
import { SHELL } from "./Page";
import { DashMenu, DashSide } from "./dash/DashNav";
import { RoleMenu } from "./dash/RoleMenu";
import { TabBar } from "./TabBar";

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
          {role && <RoleMenu label={role} />}
          {/* The night and the time together, on the left. */}
          <span className="flex items-center gap-3 whitespace-nowrap max-[560px]:hidden">
            {night && <span className="type-mono text-text-2">{shortDate(night)}</span>}
            {night && <span aria-hidden="true" className="h-4 w-px bg-line-strong" />}
            <LiveClock />
          </span>
          {centre && <span className="mx-auto hidden min-w-0 truncate lg:block">{centre}</span>}
          <span className="ml-auto flex items-center gap-2">
            <LangToggle full />
            <ThemeToggle />
            {/* The menu button sits on the right, the same place as on the public pages. */}
            <DashMenu />
          </span>
        </div>
      </header>
      {/* The same bottom bar as the public pages, on a phone. */}
      <TabBar />
    </>
  );
}
