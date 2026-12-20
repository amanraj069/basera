"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons/Icon";
import { T } from "./T";

// The team screens count as the Teams tab.
const TEAM = ["/signin", "/control", "/crew", "/shelter", "/volunteer"];

const TABS: { href: string; icon: IconName; en: string; hi: string; main?: boolean }[] = [
  { href: "/", icon: "shelter", en: "Home", hi: "होम" },
  { href: "/tonight", icon: "bed", en: "Tonight", hi: "आज रात" },
  { href: "/report", icon: "camera", en: "Report", hi: "सूचना", main: true },
  { href: "/blankets", icon: "blanket", en: "Blankets", hi: "कंबल" },
  { href: "/signin", icon: "people", en: "Teams", hi: "टीम" },
];

// The bar at the bottom of the public pages on a phone, like an app. Report
// is the one thing a passerby comes for, so it sits raised in a bump in the
// bar, larger than the rest.
export function TabBar() {
  const path = usePathname();
  const on = (href: string) =>
    href === "/"
      ? path === "/"
      : href === "/signin"
        ? TEAM.some((t) => path.startsWith(t))
        : path.startsWith(href);
  return (
    <nav
      aria-label="Sections"
      data-tabbar
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] sm:hidden"
    >
      {/* The bump: the top of a circle in the bar's own colour and line, with
          the bar's line covered where the circle meets it. All solid, so the
          raised button is never seen through or cut. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 h-[24px] w-[68px] -translate-x-1/2 overflow-hidden"
      >
        <span className="absolute top-0 left-0 size-[68px] rounded-full border border-line bg-bg" />
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-px left-1/2 h-px w-[64px] -translate-x-1/2 bg-bg"
      />
      <ul className="mx-auto grid h-[60px] max-w-[480px] grid-cols-5 items-stretch px-1">
        {TABS.map((t) => (
          <li key={t.href} className="grid">
            <Link
              href={t.href}
              aria-current={on(t.href) ? "page" : undefined}
              className="group flex flex-col items-center justify-center gap-1 rounded-control text-text-3 transition-colors duration-150 aria-[current=page]:text-text"
            >
              {/* Report is drawn in ink, black in light and white in dark,
                  whatever colour the page's main buttons use. */}
              {t.main ? (
                <span className="relative z-10 -mt-[24px] mb-0.5 grid size-[52px] place-items-center rounded-full bg-text text-bg shadow-[0_4px_12px_-4px_rgba(13,19,24,0.5)] transition-transform duration-150 group-active:scale-[0.94]">
                  <Icon name={t.icon} size={24} />
                </span>
              ) : (
                <span className="grid h-8 w-12 place-items-center rounded-full transition-[background-color,transform] duration-150 group-active:scale-[0.94] group-aria-[current=page]:bg-brand-tint group-aria-[current=page]:text-brand">
                  <Icon name={t.icon} size={20} />
                </span>
              )}
              <span className="text-[10.5px] leading-none font-[500] tracking-[0.01em]">
                <T fixed en={t.en} hi={t.hi} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
