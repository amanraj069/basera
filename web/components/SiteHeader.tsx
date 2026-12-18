import Link from "next/link";
import { Mark } from "./Mark";
import { LangToggle } from "./LangToggle";
import { ThemeToggle } from "./ThemeToggle";
import { T } from "./T";

const NAV = [
  { href: "/tonight", en: "Tonight", hi: "आज रात" },
  { href: "/#how", en: "How it works", hi: "कैसे काम करता है" },
  { href: "/night", en: "Demo replay", hi: "डेमो रीप्ले" },
  { href: "/#privacy", en: "Privacy", hi: "निजता" },
  { href: "/about", en: "About", hi: "परिचय" },
];

// The header on the public pages.
export function SiteHeader() {
  return (
    <div className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-md">
      <header className="mx-auto flex h-16 max-w-[1200px] items-center gap-8 px-6 max-sm:px-4">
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
        <nav aria-label="Main" className="type-body-sm flex gap-7 text-text-2 max-lg:hidden">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-control hover:text-text">
              <T en={n.en} hi={n.hi} />
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <LangToggle />
          <ThemeToggle />
          <Link
            href="/about#try"
            className="type-body-sm rounded-control border border-line-strong bg-surface px-3 py-[7px] font-[500] shadow-xs hover:bg-panel max-md:hidden"
          >
            <T en="Team sign in" hi="टीम साइन इन" />
          </Link>
          <Link
            href="/report"
            className="type-body-sm rounded-control bg-brand px-3.5 py-2 font-[500] whitespace-nowrap text-on-brand shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-brand-hover max-sm:hidden"
          >
            <T en="Share a location" hi="जगह बताइए" />
          </Link>
        </div>
      </header>
    </div>
  );
}
