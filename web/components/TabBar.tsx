"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons/Icon";
import { T } from "./T";

const TABS: { href: string; icon: IconName; en: string; hi: string; main?: boolean }[] = [
  { href: "/", icon: "shelter", en: "Home", hi: "होम" },
  { href: "/tonight", icon: "bed", en: "Tonight", hi: "आज रात" },
  { href: "/report", icon: "pin", en: "Report", hi: "सूचना", main: true },
  { href: "/blankets", icon: "blanket", en: "Blankets", hi: "कंबल" },
  { href: "/signin", icon: "people", en: "Teams", hi: "टीम" },
];

// The bar at the bottom of the public pages on a phone, like an app.
export function TabBar() {
  const path = usePathname();
  const on = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <nav
      aria-label="Sections"
      data-tabbar
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden"
    >
      <ul className="mx-auto grid h-[60px] max-w-[480px] grid-cols-5 items-stretch px-1">
        {TABS.map((t) => (
          <li key={t.href} className="grid">
            <Link
              href={t.href}
              aria-current={on(t.href) ? "page" : undefined}
              className="group flex flex-col items-center justify-center gap-1 rounded-control text-text-3 transition-colors duration-150 aria-[current=page]:text-text"
            >
              {t.main ? (
                <span className="grid h-8 w-12 place-items-center rounded-full bg-text text-bg shadow-[var(--sh-xs)] transition-transform duration-150 group-active:scale-[0.94]">
                  <Icon name={t.icon} size={20} />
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
