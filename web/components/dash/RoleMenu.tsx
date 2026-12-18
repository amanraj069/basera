"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "@/lib/session";
import { ROLES, useRoleOpener } from "../Roles";
import { Icon } from "../icons/Icon";
import { Spinner } from "../Buttons";
import { T, W } from "../T";
import { roleOf } from "./role";

const TEAM = {
  "/control": "officer",
  "/crew": "crew",
  "/shelter": "caretaker",
  "/volunteer": "volunteer",
};

// The role chip in the top bar. It opens a menu of the team screens, so a
// tap switches role in place and never leaves the page by surprise.
export function RoleMenu({ label }: { label: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const here = roleOf(usePathname());
  const { open: go, busy, failed } = useRoleOpener();

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  // Off the team screens, such as the replay, there is no role to show.
  if (!here) return null;
  return (
    <div ref={box} className="relative" data-topbar-brand>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="type-label inline-flex h-8 items-center gap-1.5 rounded-control border border-line bg-surface pr-2 pl-3 whitespace-nowrap text-text shadow-xs transition-colors duration-150 hover:border-line-strong"
      >
        {label}
        <Icon
          name="chevron-down"
          size={16}
          className={`text-text-3 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div
          role="menu"
          className="pop-in absolute top-[calc(100%+6px)] left-0 z-50 w-[232px] rounded-panel bg-surface p-1.5 shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-md)]"
        >
          <p className="type-caption px-2.5 pt-1.5 pb-1 text-text-3">
            <T en="Switch role" hi="भूमिका बदलें" />
          </p>
          {ROLES.map((r) => {
            const on = TEAM[r.to as keyof typeof TEAM] === here;
            return (
              <button
                key={r.user}
                type="button"
                role="menuitemradio"
                aria-checked={on}
                disabled={busy !== null}
                onClick={() => {
                  if (on) return setOpen(false);
                  void go(r.user, r.to);
                }}
                className="type-label flex h-10 w-full items-center gap-2.5 rounded-control px-2.5 text-left text-text-2 transition-colors duration-150 hover:bg-surface-sunken hover:text-text aria-checked:text-text"
              >
                <Icon name={r.icon} size={20} />
                <span className="min-w-0 flex-1 truncate">
                  <W w={r.name} />
                </span>
                {busy === r.user ? (
                  <Spinner />
                ) : on ? (
                  <Icon name="check" size={16} className="text-brand" />
                ) : null}
              </button>
            );
          })}
          {failed && (
            <p role="alert" className="type-caption px-2.5 py-1.5 text-escalated">
              <T en="Could not switch. Try again." hi="बदल नहीं सका। फिर कोशिश करें।" />
            </p>
          )}
          <div className="my-1 h-px bg-line" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              signOut();
              router.push("/");
            }}
            className="type-label flex h-10 w-full items-center gap-2.5 rounded-control px-2.5 text-left text-text-2 transition-colors duration-150 hover:bg-surface-sunken hover:text-text"
          >
            <Icon name="arrow-right" size={20} />
            <T en="Sign out" hi="साइन आउट" />
          </button>
        </div>
      )}
    </div>
  );
}
