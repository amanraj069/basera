import Link from "next/link";
import { T } from "./T";
import { CONTAINER } from "./Page";
import { Wordmark } from "./SiteHeader";
import { Icon } from "./icons/Icon";

const COLS = [
  {
    head: { en: "Product", hi: "प्रोडक्ट" },
    links: [
      { href: "/report", en: "Share a location", hi: "जगह बताइए" },
      { href: "/tonight", en: "Free beds tonight", hi: "आज रात के खाली बिस्तर" },
      { href: "/night", en: "Night replay", hi: "रात का रीप्ले" },
    ],
  },
  {
    head: { en: "Teams", hi: "टीमें" },
    links: [
      { href: "/control", en: "Control room", hi: "कंट्रोल रूम" },
      { href: "/crew", en: "Van crew", hi: "वैन क्रू" },
      { href: "/shelter", en: "Shelter caretaker", hi: "आश्रय देखभालकर्ता" },
    ],
  },
  {
    head: { en: "Trust", hi: "भरोसा" },
    links: [
      { href: "/#privacy", en: "Privacy", hi: "निजता" },
      { href: "/about#data", en: "Where the numbers come from", hi: "आँकड़े कहाँ से आते हैं" },
      { href: "/about", en: "How Basera works", hi: "बसेरा कैसे काम करता है" },
    ],
  },
];

const REPO = "https://github.com/amanraj069/basera";

// The footer on the public pages. The section gap above it is the page's.
export function SiteFooter() {
  return (
    <footer className="mt-[var(--space-section)] border-t border-line">
      <div className={`${CONTAINER} pt-16 pb-10`}>
        <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-8 max-md:grid-cols-2 max-sm:grid-cols-1">
          <div>
            <Wordmark size={20} />
            <p className="type-body-sm mt-4 max-w-[30em] text-text-2">
              <T
                en="A place to rest for the night. Basera is independent and has no tie up with DUSIB or any government body."
                hi="रात भर ठहरने की जगह। बसेरा स्वतंत्र है और DUSIB या किसी सरकारी संस्था से जुड़ा नहीं है।"
              />
            </p>
            <p className="type-caption mt-3 text-text-3">
              <T
                en="Shelter data from the Delhi shelter board's public pages. Map outline from OpenStreetMap contributors. Weather from Open-Meteo."
                hi="आश्रय की जानकारी दिल्ली आश्रय बोर्ड के सार्वजनिक पेजों से। नक्शे की रेखा OpenStreetMap योगदानकर्ताओं से। मौसम Open-Meteo से।"
              />
            </p>
          </div>
          {COLS.map((c) => (
            <div key={c.head.en} className="type-body-sm flex flex-col items-start gap-2.5">
              <p className="type-label text-text">
                <T fixed en={c.head.en} hi={c.head.hi} />
              </p>
              {c.links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="rounded-control text-text-2 transition-colors duration-150 hover:text-text"
                >
                  <T fixed en={l.en} hi={l.hi} />
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <p className="type-caption text-text-3">
            <T
              en="Simulated nights are always marked. Every source is listed on About."
              hi="सिम्युलेटेड रातें हमेशा चिह्नित रहती हैं। हर स्रोत परिचय पेज पर है।"
            />
          </p>
          <a
            href={REPO}
            className="group type-caption inline-flex items-center gap-1.5 rounded-control text-text-2 hover:text-text"
          >
            <T fixed en="Read the code" hi="कोड पढ़ें" />
            <Icon name="arrow-up-right" size={16} />
          </a>
        </div>
      </div>
    </footer>
  );
}
