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
export function SiteHeader({ notice = false }: { notice?: boolean }) {
  return (
    <>
      {notice && (
        <Link
          href="/night"
          className="type-body-sm block bg-ink px-4 py-2.5 text-center text-on-ink-2 hover:text-on-ink"
        >
          <T
            en={
              <>
                Basera is a working prototype. No rescue team uses it yet.{" "}
                <span className="font-[500] text-on-ink">Replay a demo night →</span>
              </>
            }
            hi={
              <>
                बसेरा अभी एक चालू प्रोटोटाइप है। कोई बचाव दल इसे अभी इस्तेमाल नहीं करता।{" "}
                <span className="font-[500] text-on-ink">डेमो रात देखें →</span>
              </>
            }
          />
        </Link>
      )}
      <header className="mx-auto flex h-[72px] max-w-[1200px] items-center gap-8 px-6 max-sm:px-4">
        <Link
          href="/"
          aria-label="Basera home"
          className="flex items-center gap-2.5 rounded-control whitespace-nowrap"
        >
          <Mark />
          <span className="font-display text-[22px] leading-none font-[600] tracking-[-0.035em]">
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
            className="type-body-sm rounded-control px-3 py-2 font-[500] hover:bg-panel max-md:hidden"
          >
            <T en="Team sign in" hi="टीम साइन इन" />
          </Link>
          <Link
            href="/report"
            className="type-body-sm rounded-control bg-brand px-4 py-2 font-[500] whitespace-nowrap text-on-brand hover:bg-brand-hover max-sm:hidden"
          >
            <T en="Share a location" hi="जगह बताइए" />
          </Link>
        </div>
      </header>
    </>
  );
}
