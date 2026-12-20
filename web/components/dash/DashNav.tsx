"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession, type Role } from "@/lib/session";
import type { Words } from "@/lib/lang";
import { Icon, type IconName } from "../icons/Icon";
import { Mark } from "../Mark";
import { Sheet } from "../Sheet";
import { T, W } from "../T";
import { roleOf } from "./role";

interface Item {
  href: string;
  icon: IconName;
  name: Words;
}

// The pages each team works from.
const WORK: Record<Role, { name: Words; icon: IconName; items: Item[] }> = {
  officer: {
    icon: "officer",
    name: { en: "Night officer", hi: "रात के अफ़सर" },
    items: [
      { href: "/control", icon: "plan", name: { en: "Control room", hi: "कंट्रोल रूम" } },
      { href: "/control/history", icon: "tally", name: { en: "Past nights", hi: "पिछली रातें" } },
      { href: "/control/shelters", icon: "shelter", name: { en: "Shelters", hi: "रैन बसेरे" } },
    ],
  },
  crew: {
    icon: "van",
    name: { en: "Van crew", hi: "वैन क्रू" },
    items: [
      { href: "/crew", icon: "van", name: { en: "Tonight's run", hi: "आज रात का रन" } },
      { href: "/crew/history", icon: "tally", name: { en: "Past runs", hi: "पिछले रन" } },
    ],
  },
  caretaker: {
    icon: "caretaker",
    name: { en: "Shelter caretaker", hi: "आश्रय देखभालकर्ता" },
    items: [
      { href: "/shelter", icon: "bed", name: { en: "Free beds", hi: "खाली बिस्तर" } },
      {
        href: "/shelter/blankets",
        icon: "blanket",
        name: { en: "Blankets and jackets", hi: "कंबल और जैकेट" },
      },
      { href: "/shelter/history", icon: "tally", name: { en: "Past nights", hi: "पिछली रातें" } },
    ],
  },
  volunteer: {
    icon: "blanket",
    name: { en: "Volunteer", hi: "स्वयंसेवक" },
    items: [{ href: "/volunteer", icon: "blanket", name: { en: "Bundles", hi: "बंडल" } }],
  },
};

// Public pages every team may want one tap away.
const SITE: Item[] = [
  { href: "/tonight", icon: "night", name: { en: "Free beds tonight", hi: "आज रात खाली बिस्तर" } },
  { href: "/blankets", icon: "people", name: { en: "Blanket Run", hi: "कंबल सेवा" } },
];

const ROW =
  "type-label flex h-11 items-center gap-3 rounded-control px-3 text-text-2 transition-colors duration-150 hover:bg-surface-sunken hover:text-text aria-[current=page]:bg-brand-tint aria-[current=page]:text-brand";

function Links({
  role,
  onGo,
  at,
  rail = false,
}: {
  role: Role;
  onGo?: () => void;
  at?: string;
  rail?: boolean;
}) {
  const here = usePathname();
  const path = (at ?? here).replace(/\/$/, "") || "/";
  const row = (i: Item) => (
    <li key={i.href}>
      <Link
        href={i.href}
        onClick={onGo}
        aria-current={path === i.href ? "page" : undefined}
        title={rail ? i.name.en : undefined}
        className={`${ROW} ${rail ? "justify-center px-0" : ""}`}
      >
        <Icon name={i.icon} size={20} />
        <span className={rail ? "sr-only" : ""}>
          <W w={i.name} />
        </span>
      </Link>
    </li>
  );
  return (
    <>
      <p className={`type-caption px-3 pb-1.5 text-text-3 ${rail ? "sr-only" : ""}`}>
        <T en="Workspace" hi="कार्यस्थल" />
      </p>
      <ul className="flex flex-col gap-0.5">{WORK[role].items.map(row)}</ul>
      {rail && <hr className="my-3 border-line" />}
      <p className={`type-caption mt-6 px-3 pb-1.5 text-text-3 ${rail ? "sr-only" : ""}`}>
        <T en="Public pages" hi="सार्वजनिक पेज" />
      </p>
      <ul className="flex flex-col gap-0.5">{SITE.map(row)}</ul>
    </>
  );
}

function Account({ role, onGo }: { role: Role; onGo?: () => void }) {
  const { session } = useSession();
  return (
    <div className="flex items-center gap-3 rounded-panel bg-surface-sunken p-3 shadow-[0_0_0_1px_var(--line)]">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-tint text-brand">
        <Icon name={WORK[role].icon} size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="type-label block truncate">
          <W w={WORK[role].name} />
        </span>
        {/* A seeded account id, never a person's name. */}
        <span className="type-mono block truncate text-[12px] text-text-3">
          {session?.user ?? ""}
        </span>
      </span>
      <Link
        href="/signin"
        onClick={onGo}
        className="type-caption rounded-control px-2 py-1 text-brand hover:text-brand-hover"
      >
        <T en="Switch" hi="बदलें" />
      </Link>
    </div>
  );
}

const SIDE_KEY = "basera-side";

// The side menu of a team screen, fixed to the left on a wide screen.
export function DashSide({ path }: { path?: string }) {
  const here = usePathname();
  const role = roleOf(path ?? here);
  // The menu folds to a rail of icons. The choice is kept in this browser.
  const [rail, setRail] = useState(false);
  useEffect(() => {
    try {
      setRail(localStorage.getItem(SIDE_KEY) === "rail");
    } catch {
      // Storage can be blocked. The menu just stays open.
    }
  }, []);
  const fold = () => {
    const next = !rail;
    setRail(next);
    try {
      localStorage.setItem(SIDE_KEY, next ? "rail" : "full");
    } catch {
      // Not kept, and that is fine.
    }
  };
  if (!role) return null;
  return (
    <aside
      data-sidebar={rail ? "rail" : "full"}
      aria-label="Team menu"
      className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-line bg-surface pt-3 pb-4 transition-[width] duration-200 max-lg:hidden ${
        rail ? "w-[72px] px-3" : "w-[272px] px-4"
      }`}
    >
      <div className={`mb-6 flex h-8 items-center ${rail ? "justify-center" : "justify-between"}`}>
        {!rail && (
          <Link
            href="/"
            aria-label="Basera home"
            className="flex h-8 items-center gap-2.5 rounded-control px-3"
          >
            <Mark size={22} />
            <span className="font-display text-[17px] leading-none font-[600] tracking-[-0.03em]">
              basera
            </span>
          </Link>
        )}
        <button
          type="button"
          onClick={fold}
          aria-expanded={!rail}
          data-testid="side-fold"
          className="grid size-8 place-items-center rounded-control text-text-2 transition-colors duration-150 hover:bg-surface-sunken hover:text-text"
        >
          <span className={`transition-transform duration-200 ${rail ? "rotate-180" : ""}`}>
            <Icon name="chevron-left" size={16} />
          </span>
          <span className="sr-only">
            {rail ? <T en="Open the menu" hi="मेन्यू खोलें" /> : <T en="Fold the menu" hi="मेन्यू समेटें" />}
          </span>
        </button>
      </div>
      <nav aria-label="Team pages" className="min-h-0 flex-1 overflow-y-auto">
        <Links role={role} at={path} rail={rail} />
      </nav>
      {rail ? (
        <Link
          href="/signin"
          title="Switch role"
          className="mx-auto grid size-10 place-items-center rounded-full bg-brand-tint text-brand"
        >
          <Icon name={WORK[role].icon} size={20} />
          <span className="sr-only">
            <T en="Switch role" hi="भूमिका बदलें" />
          </span>
        </Link>
      ) : (
        <Account role={role} />
      )}
    </aside>
  );
}

// On a narrow screen the same menu opens as a sheet from the top bar.
export function DashMenu() {
  const role = roleOf(usePathname());
  const [open, setOpen] = useState(false);
  if (!role) return null;
  return (
    <>
      <button
        type="button"
        aria-label="Team menu"
        onClick={() => setOpen(true)}
        className="grid size-9 shrink-0 place-items-center rounded-control text-text-2 hover:text-text lg:hidden"
      >
        <Icon name="menu" size={20} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} label="Team menu">
        <nav aria-label="Team pages">
          <Links role={role} onGo={() => setOpen(false)} />
        </nav>
        <Account role={role} onGo={() => setOpen(false)} />
      </Sheet>
    </>
  );
}
