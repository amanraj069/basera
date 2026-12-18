"use client";

import Link from "next/link";
import { CONTAINER } from "./Page";
import { usePathname } from "next/navigation";
import { Mark } from "./Mark";
import { LangToggle } from "./LangToggle";
import { ThemeToggle } from "./ThemeToggle";
import { T } from "./T";

const NAV = [
  { href: "/tonight", en: "Tonight", hi: "आज रात" },
  { href: "/#how", en: "How it works", hi: "कैसे काम करता है" },
  { href: "/night", en: "Night replay", hi: "रात का रीप्ले" },
  { href: "/#privacy", en: "Privacy", hi: "निजता" },
  { href: "/about", en: "About", hi: "परिचय" },
];

// The header on the public pages.
export function SiteHeader() {
  const path = usePathname();
  return (
    <div className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-md">
      <header className={`${CONTAINER} flex h-16 items-center gap-8`}>
        <Link
          href="/"
          aria-label="Basera home"
          className="flex items-center gap-2.5 rounded-control whitespace-nowrap"
        >
          <Mark />
          <span className="font-display text-[20px] leading-none font-[600] tracking-[-0.04em]">
            basera
          </span>
        </Link>
        <nav
          aria-label="Main"
          className="type-body-sm -ml-2 flex gap-1 text-center text-text-2 max-lg:hidden"
        >
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={path === n.href ? "page" : undefined}
              className="nav-link aria-[current=page]:font-[500] aria-[current=page]:text-text"
            >
              <T fixed en={n.en} hi={n.hi} />
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <LangToggle />
          <ThemeToggle />
          <Link
            href="/about#try"
            className="type-body-sm rounded-control border border-line-strong bg-surface px-3 py-[7px] font-[500] shadow-xs transition-[background-color,border-color,transform] duration-150 hover:border-text-3 hover:bg-panel active:scale-[0.97] max-md:hidden"
          >
            <T fixed en="Team sign in" hi="टीम साइन इन" />
          </Link>
          <Link
            href="/report"
            className="type-body-sm rounded-control bg-brand px-3.5 py-2 font-[500] whitespace-nowrap text-on-brand shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-[background-color,box-shadow,transform] duration-150 hover:bg-brand-hover hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_0_0_4px_color-mix(in_srgb,var(--brand)_16%,transparent)] active:scale-[0.97] max-sm:hidden"
          >
            <T fixed en="Share a location" hi="जगह बताइए" />
          </Link>
        </div>
      </header>
    </div>
  );
}
