"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Words } from "@/lib/lang";
import { Arrow } from "@/components/Arrow";
import { Spinner, buttonClass } from "@/components/Buttons";
import { IconTile } from "@/components/icons/Icon";
import { PASSERBY, ROLES, useRoleOpener } from "@/components/Roles";
import { T, W } from "@/components/T";

const FAILED: Words = {
  en: "Sign in did not work. The accounts may be offline. Try again in a minute.",
  hi: "साइन इन नहीं हुआ। खाते शायद बंद हैं। एक मिनट बाद फिर कोशिश करें।",
};

const CARD = "card card-link group flex flex-col items-start gap-3 p-5 text-left";

// The five roles in one row, for the About page. Each team card signs in
// with a ready made account and opens that screen.
export function RoleRow() {
  const { open, busy, failed } = useRoleOpener();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <div className="flex flex-col gap-4">
      <div
        role="group"
        aria-label="Try a role"
        data-ready={ready}
        className="grid grid-cols-5 gap-4 max-lg:grid-cols-2 max-sm:grid-cols-1"
      >
        {ROLES.map((r) => (
          <button
            key={r.user}
            type="button"
            aria-label={r.name.en}
            disabled={busy !== null}
            onClick={() => void open(r.user, r.to)}
            className={`${CARD} ${busy && busy !== r.user ? "opacity-40" : ""}`}
          >
            <span className="flex items-center gap-3">
              <IconTile name={r.icon} />
              <span className="type-heading">
                <W w={r.name} />
              </span>
            </span>
            <span className="type-body-sm text-text-2">
              <W w={r.what} />
            </span>
            <span className={`${buttonClass("secondary", "sm")} mt-auto`}>
              {busy === r.user ? <Spinner /> : null}
              <T fixed en="Open" hi="खोलें" />
              {busy === r.user ? null : <Arrow />}
            </span>
          </button>
        ))}
        <Link href={PASSERBY.to} className={CARD}>
          <span className="flex items-center gap-3">
            <IconTile name={PASSERBY.icon} />
            <span className="type-heading">
              <W w={PASSERBY.name} />
            </span>
          </span>
          <span className="type-body-sm text-text-2">
            <W w={PASSERBY.what} />
          </span>
          <span className={`${buttonClass("secondary", "sm")} mt-auto`}>
            <T fixed en="Open" hi="खोलें" />
            <Arrow />
          </span>
        </Link>
      </div>
      {failed && (
        <p role="alert" className="type-body-sm text-text-2">
          <W w={FAILED} />
        </p>
      )}
    </div>
  );
}
