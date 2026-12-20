"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { CONTAINER } from "./Page";
import { Mark } from "./Mark";
import { LangToggle } from "./LangToggle";
import { ThemeToggle } from "./ThemeToggle";
import { Sheet } from "./Sheet";
import { ROLES, PASSERBY } from "./Roles";
import { Icon } from "./icons/Icon";
import { buttonClass } from "./Buttons";
import { T, W } from "./T";
import { TabBar } from "./TabBar";

const NAV = [
  { href: "/tonight", en: "Tonight", hi: "आज रात" },
  { href: "/blankets", en: "Blanket Run", hi: "कंबल सेवा" },
  { href: "/about", en: "About", hi: "परिचय" },
];

export function Wordmark({ size = 22 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5 whitespace-nowrap">
      <Mark size={size} />
      <span className="font-display text-[17px] leading-none font-[600] tracking-[-0.03em]">
        basera
      </span>
    </span>
  );
}

// The header on the public pages. Every box has a fixed size, so nothing
// moves when the language or the theme changes.
export function SiteHeader() {
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  return (
    <>
      <TabBar />
      <div className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-md">
        <header className={`${CONTAINER} flex h-16 items-center gap-8 max-sm:h-14`}>
          <Link href="/" aria-label="Basera home" className="rounded-control">
            <Wordmark />
          </Link>
          <nav aria-label="Main" className="flex flex-1 justify-center gap-1 max-lg:hidden">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={path === n.href ? "page" : undefined}
                className="nav-link type-body-sm relative inline-flex h-9 items-center rounded-control px-3.5 text-text-2 aria-[current=page]:text-text aria-[current=page]:after:absolute aria-[current=page]:after:bottom-[3px] aria-[current=page]:after:left-1/2 aria-[current=page]:after:h-[2px] aria-[current=page]:after:w-3 aria-[current=page]:after:-translate-x-1/2 aria-[current=page]:after:rounded-full aria-[current=page]:after:bg-text"
              >
                <T fixed en={n.en} hi={n.hi} />
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1.5 max-lg:ml-auto">
            <LangToggle />
            <ThemeToggle />
            <span className="mx-1 h-5 w-px bg-line max-md:hidden" aria-hidden="true" />
            <Link
              href="/signin"
              className={`${buttonClass("secondary", "sm")} w-[84px] max-md:hidden`}
            >
              <T fixed en="Sign in" hi="साइन इन" />
            </Link>
            <Link
              href="/report"
              className={`${buttonClass("primary", "sm")} gap-1.5 max-[480px]:hidden`}
            >
              <T fixed en="Found homeless?" hi="बेघर देखा?" />
              <Icon name="pin" size={16} />
            </Link>
            <button
              type="button"
              aria-label="Menu"
              onClick={() => setMenu(true)}
              className="grid size-9 place-items-center rounded-control text-text-2 hover:text-text lg:hidden max-[480px]:size-11"
            >
              <Icon name="menu" size={20} />
            </button>
          </div>
        </header>
        <Sheet open={menu} onClose={() => setMenu(false)} label="Menu">
          <nav aria-label="Menu" className="flex flex-col">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setMenu(false)}
                className="type-body flex h-12 items-center justify-between border-b border-line"
              >
                <T en={n.en} hi={n.hi} />
                <Icon name="chevron-right" size={16} className="text-text-3" />
              </Link>
            ))}
          </nav>
          <p className="type-label mt-2 text-text-3">
            <T en="Team screens" hi="टीम स्क्रीन" />
          </p>
          <div className="grid grid-cols-2 gap-2">
            {/* The longest name goes last and takes the whole row, centred,
                so no tile wraps onto two lines. */}
            {[
              ...ROLES.filter((r) => r.to !== "/shelter"),
              PASSERBY,
              ...ROLES.filter((r) => r.to === "/shelter"),
            ].map((r) => (
              <Link
                key={r.to}
                href={r.to}
                onClick={() => setMenu(false)}
                className={`card type-label flex items-center gap-2.5 p-3 ${r.to === "/shelter" ? "col-span-2 justify-center" : ""}`}
              >
                <Icon name={r.icon} size={20} className="text-text-2" />
                <W w={r.name} />
              </Link>
            ))}
          </div>
          <Link
            href="/report"
            onClick={() => setMenu(false)}
            className={buttonClass("primary", "lg")}
          >
            <T en="Found homeless?" hi="बेघर देखा?" />
          </Link>
        </Sheet>
      </div>
    </>
  );
}
