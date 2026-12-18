import Link from "next/link";
import { T } from "./T";
import { Mark } from "./Mark";
import { CONTAINER } from "./Page";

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

// The footer on the public pages.
export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className={`${CONTAINER} pt-14 pb-12`}>
        <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-8 max-md:grid-cols-2 max-sm:grid-cols-1">
          <div>
            <p className="flex items-center gap-2 font-display text-[18px] leading-none font-[600] tracking-[-0.04em]">
              <Mark size={20} />
              basera
            </p>
            <p className="type-body-sm mt-3 max-w-[30em] text-text-2">
              <T
                en="A place to rest for the night. Basera is independent and has no tie up with DUSIB or any government body. Map outline from OpenStreetMap contributors."
                hi="रात भर ठहरने की जगह। बसेरा स्वतंत्र है और DUSIB या किसी सरकारी संस्था से जुड़ा नहीं है। नक्शे की रेखा OpenStreetMap योगदानकर्ताओं से।"
              />
            </p>
          </div>
          {COLS.map((c) => (
            <div key={c.head.en} className="type-body-sm flex flex-col gap-2.5">
              <p className="font-[600]">
                <T fixed en={c.head.en} hi={c.head.hi} />
              </p>
              {c.links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="self-start rounded-control text-text-2 hover:text-text"
                >
                  <T fixed en={l.en} hi={l.hi} />
                </Link>
              ))}
            </div>
          ))}
        </div>
        <p className="type-body-sm mt-14 border-t border-line pt-6 text-text-3">
          <T
            en="Numbers carry a tag: REAL, ESTIMATE, LIVE, SIMULATED or AI WRITTEN."
            hi="हर संख्या पर एक टैग है: REAL, ESTIMATE, LIVE, SIMULATED या AI WRITTEN।"
          />
        </p>
      </div>
    </footer>
  );
}
