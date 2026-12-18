import Link from "next/link";
import { T } from "./T";

const COLS = [
  {
    head: { en: "Product", hi: "प्रोडक्ट" },
    links: [
      { href: "/report", en: "Share a location", hi: "जगह बताइए" },
      { href: "/tonight", en: "Free beds tonight", hi: "आज रात के खाली बिस्तर" },
      { href: "/night", en: "Demo replay", hi: "डेमो रीप्ले" },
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
    <footer className="mx-auto max-w-[1200px] px-6 pt-24 pb-12 max-sm:px-4">
      <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-8 max-md:grid-cols-2 max-sm:grid-cols-1">
        <div>
          <p className="font-display text-[20px] leading-none font-[600] tracking-[-0.035em]">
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
              <T en={c.head.en} hi={c.head.hi} />
            </p>
            {c.links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="self-start rounded-control text-text-2 hover:text-text"
              >
                <T en={l.en} hi={l.hi} />
              </Link>
            ))}
          </div>
        ))}
      </div>
    </footer>
  );
}
