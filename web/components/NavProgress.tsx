"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { PublicSkeleton, ScreenSkeleton } from "./PageSkeleton";

// The working screens use the top bar and the wider shell.
const SCREENS = ["/control", "/crew", "/shelter", "/volunteer", "/night"];
// Fast pages never flash a skeleton.
const WAIT = 160;

// Answers every tap on a link at once: a thin bar runs along the top, the
// tapped link dims, and if the page takes a moment its skeleton shows until
// the real page is on screen.
export function NavProgress() {
  const path = usePathname();
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState<string | null>(null);
  const shell = useRef<number | undefined>(undefined);
  const tapped = useRef<HTMLAnchorElement | null>(null);
  const timer = useRef<number | undefined>(undefined);

  // The new page has arrived.
  useEffect(() => {
    tapped.current?.removeAttribute("aria-busy");
    tapped.current = null;
    window.clearTimeout(timer.current);
    window.clearTimeout(shell.current);
    setBusy(false);
    setTarget(null);
  }, [path]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      tapped.current?.removeAttribute("aria-busy");
      tapped.current = a;
      a.setAttribute("aria-busy", "true");
      setBusy(true);
      window.clearTimeout(shell.current);
      shell.current = window.setTimeout(() => setTarget(url.pathname), WAIT);
      // Never leave the bar running if the page fails to change.
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        a.removeAttribute("aria-busy");
        setBusy(false);
        setTarget(null);
      }, 8000);
    };
    // Capture, because the router has already handled the click by the time it bubbles.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  if (!busy) return null;
  return (
    <>
      <div
        role="progressbar"
        aria-label="Loading page"
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] overflow-hidden"
      >
        <div className="nav-bar h-full w-full bg-brand" />
      </div>
      {target && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-bg" data-testid="nav-skeleton">
          {SCREENS.some((p) => target.startsWith(p)) ? (
            <ScreenSkeleton path={target} overlay />
          ) : (
            <PublicSkeleton path={target} />
          )}
        </div>
      )}
    </>
  );
}
