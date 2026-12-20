"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SkeletonFor } from "./PageSkeleton";

// Fast pages never flash a skeleton.
const WAIT = 160;
// How long a warmed page is left alone before it is warmed again.
const WARM_AGAIN = 30_000;

// The page a tap on this element would open, or null if it stays here.
function targetOf(el: EventTarget | null): URL | null {
  const a = (el as Element | null)?.closest?.("a");
  if (!a || a.target === "_blank" || a.hasAttribute("download")) return null;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.pathname === location.pathname) return null;
  return url;
}

// Answers every tap on a link at once: a thin bar runs along the top, the
// tapped link dims, and if the page takes a moment its skeleton shows until
// the real page is on screen.
export function NavProgress() {
  const path = usePathname();
  const router = useRouter();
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
      const url = targetOf(e.target);
      if (!url) return;
      const a = (e.target as Element).closest("a")!;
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

  // A built site fetches each linked page ahead, so a tap opens it at once and
  // the address changes with it. The dev server does not, so here a page is
  // fetched as soon as the pointer or focus reaches its link.
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    const warmed = new Map<string, number>();
    const onIntent = (e: Event) => {
      const url = targetOf(e.target);
      if (!url) return;
      const href = url.pathname + url.search;
      const at = warmed.get(href) ?? 0;
      if (Date.now() - at < WARM_AGAIN) return;
      warmed.set(href, Date.now());
      router.prefetch(href);
    };
    const kinds = ["pointerover", "focusin", "touchstart"] as const;
    kinds.forEach((k) => document.addEventListener(k, onIntent, { capture: true, passive: true }));
    return () => kinds.forEach((k) => document.removeEventListener(k, onIntent, true));
  }, [router]);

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
        <div
          className="fixed inset-0 z-50 overflow-hidden bg-bg"
          data-testid="nav-skeleton"
          data-nav-skeleton
        >
          <SkeletonFor path={target} />
        </div>
      )}
    </>
  );
}
