import { FooterMark } from "./FooterMark";
import Link from "next/link";
import { T } from "./T";
import { CONTAINER } from "./Page";
import { Wordmark } from "./SiteHeader";
import { Snowflake } from "./Snowflake";
import { StarField } from "./home/Space";
import { Snow } from "./home/Snow";
import { SnowDrift } from "./SnowDrift";

// Where the footer crystals sit: position, size, strength and how slowly they turn.
const FLAKES = [
  { x: "8%", y: "18%", s: 44, o: 0.35, d: 60 },
  { x: "17%", y: "62%", s: 20, o: 0.45, d: 40 },
  { x: "30%", y: "8%", s: 16, o: 0.4, d: 34 },
  { x: "47%", y: "4%", s: 26, o: 0.32, d: 52 },
  { x: "66%", y: "10%", s: 18, o: 0.42, d: 38 },
  { x: "80%", y: "40%", s: 56, o: 0.3, d: 70 },
  { x: "91%", y: "12%", s: 22, o: 0.4, d: 44 },
];

const COLS = [
  {
    head: { en: "Product", hi: "प्रोडक्ट" },
    links: [
      { href: "/report", en: "Share a location", hi: "जगह बताइए" },
      { href: "/tonight", en: "Free beds tonight", hi: "आज रात के खाली बिस्तर" },
      { href: "/blankets", en: "Blanket Run", hi: "कंबल सेवा" },
      { href: "/blankets/give", en: "Give a blanket", hi: "कंबल दीजिए" },
      { href: "/night", en: "Watch a night replay", hi: "एक रात का रीप्ले देखें" },
    ],
  },
  {
    head: { en: "Teams", hi: "टीमें" },
    links: [
      { href: "/control", en: "Control room", hi: "कंट्रोल रूम" },
      { href: "/crew", en: "Van crew", hi: "वैन क्रू" },
      { href: "/shelter", en: "Shelter caretaker", hi: "आश्रय देखभालकर्ता" },
      { href: "/volunteer", en: "Volunteer", hi: "स्वयंसेवक" },
    ],
  },
  {
    head: { en: "Trust", hi: "भरोसा" },
    links: [
      { href: "/#privacy", en: "Privacy", hi: "निजता" },
      { href: "/about", en: "How Basera works", hi: "बसेरा कैसे काम करता है" },
    ],
  },
];

// The footer on the public pages. The section gap above it is the page's.
export function SiteFooter() {
  return (
    <footer className="relative mt-[var(--space-section)] snap-end border-t border-line">
      <SnowDrift />
      <div className={`${CONTAINER} pt-16 pb-10 max-sm:pt-8 max-sm:pb-6`}>
        <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-8 max-md:grid-cols-2 max-sm:gap-x-6 max-sm:gap-y-6">
          <div className="max-sm:col-span-2">
            <Wordmark size={20} />
            <p className="type-body-sm mt-4 max-w-[30em] text-text-2">
              <T
                en="A place to rest for the night. Basera is independent and has no tie up with DUSIB or any government body."
                hi="रात भर ठहरने की जगह। बसेरा स्वतंत्र है और DUSIB या किसी सरकारी संस्था से जुड़ा नहीं है।"
              />
            </p>
            <p className="type-caption mt-3 text-text-3 max-sm:hidden">
              <T
                en="Shelter data from the Delhi shelter board's public pages. Map outline from OpenStreetMap contributors. Weather from Open-Meteo."
                hi="आश्रय की जानकारी दिल्ली आश्रय बोर्ड के सार्वजनिक पेजों से। नक्शे की रेखा OpenStreetMap योगदानकर्ताओं से। मौसम Open-Meteo से।"
              />
            </p>
          </div>
          {COLS.map((c) => (
            <div
              key={c.head.en}
              className="type-body-sm flex flex-col items-start gap-2.5 max-sm:gap-2 max-sm:last:col-span-2 max-sm:last:flex-row max-sm:last:flex-wrap max-sm:last:items-center max-sm:last:gap-x-5 max-sm:last:border-t max-sm:last:border-line max-sm:last:pt-5 max-sm:[&:last-child>p]:w-full"
            >
              <p className="type-label text-text">
                <T fixed start en={c.head.en} hi={c.head.hi} />
              </p>
              {c.links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="rounded-control text-text-2 transition-colors duration-150 hover:text-text"
                >
                  <T fixed start en={l.en} hi={l.hi} />
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line pt-6 max-sm:mt-6 max-sm:pt-4">
          <p className="type-caption text-text-3">© 2026 Basera</p>
          <p className="type-caption flex items-center gap-5 text-text-2">
            <a
              href="mailto:amanraj3567@gmail.com"
              className="inline-flex items-center gap-1.5 rounded-control transition-colors hover:text-text"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="size-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="1.75" y="3.25" width="12.5" height="9.5" rx="2" />
                <path d="m2.5 4.5 5.5 4.25 5.5-4.25" />
              </svg>
              <T en="Contact" hi="संपर्क" />
            </a>
            <a
              href="https://github.com/amanraj069/basera"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-control transition-colors hover:text-text"
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
                <path d="M8 .9a7.1 7.1 0 0 0-2.25 13.84c.36.07.49-.15.49-.34v-1.2c-1.98.43-2.4-.95-2.4-.95-.32-.82-.79-1.04-.79-1.04-.65-.44.05-.43.05-.43.71.05 1.09.73 1.09.73.63 1.09 1.66.77 2.07.59.06-.46.25-.77.45-.95-1.58-.18-3.24-.79-3.24-3.51 0-.78.28-1.41.73-1.91-.07-.18-.32-.9.07-1.88 0 0 .6-.19 1.95.73a6.8 6.8 0 0 1 3.56 0c1.35-.92 1.95-.73 1.95-.73.39.98.14 1.7.07 1.88.45.5.73 1.13.73 1.91 0 2.73-1.66 3.33-3.25 3.5.26.22.48.65.48 1.31v1.95c0 .19.13.41.49.34A7.1 7.1 0 0 0 8 .9Z" />
              </svg>
              GitHub
            </a>
          </p>
        </div>
      </div>
      {/* The name, cut off by the bottom of the page so only its top shows. */}
      <div aria-hidden="true" className="footer-wrap select-none">
        <div className="footer-band relative isolate mx-auto overflow-hidden">
          <div className="pointer-events-none absolute bottom-[-40%] left-1/2 h-[120%] w-[80%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(120,176,214,0.28),transparent)]" />
          {/* Stars show only on the night band in dark mode. */}
          <div className="footer-night absolute inset-0">
            <StarField count={60} maxTop={80} seed={11} />
          </div>
          {FLAKES.map((f, i) => (
            <span
              key={i}
              // Phones keep every other crystal, drawn much smaller.
              className={`flake-turn footer-flake absolute max-sm:scale-[0.36] ${i % 2 ? "max-sm:hidden" : ""}`}
              style={{
                left: f.x,
                top: f.y,
                opacity: f.o,
                animationDuration: `${f.d}s`,
                animationDirection: i % 2 ? "reverse" : "normal",
              }}
            >
              <Snowflake size={f.s} />
            </span>
          ))}
          <FooterMark />
          <Snow count={45} themed />
        </div>
      </div>
    </footer>
  );
}
