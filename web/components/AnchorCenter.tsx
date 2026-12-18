"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// The header height. Anchors land in the space below it.
const BAR = 64;
// Space kept above a section that is taller than the screen.
const GAP = 24;

// Scrolls so a short section sits in the middle of the space below the
// header, and a tall one starts just under it. The home page pins its own
// sections with CSS, so it is left alone.
function center(id: string, smooth: boolean) {
  if (document.querySelector("main[data-snap]")) return false;
  const el = document.getElementById(id);
  if (!el) return false;
  const r = el.getBoundingClientRect();
  const room = innerHeight - BAR;
  const top = r.height < room ? BAR + (room - r.height) / 2 : BAR + GAP;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  scrollTo({ top: scrollY + r.top - top, behavior: smooth && !reduce ? "smooth" : "auto" });
  return true;
}

export function AnchorCenter() {
  const path = usePathname();

  // A page opened with a hash, or reached through a link to one.
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const t = setTimeout(() => center(id, false), 60);
    return () => clearTimeout(t);
  }, [path]);

  // A link to a hash on the page we are already on.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.hash || a.origin !== location.origin || a.pathname !== location.pathname) return;
      const id = decodeURIComponent(a.hash.slice(1));
      if (!document.getElementById(id) || document.querySelector("main[data-snap]")) return;
      e.preventDefault();
      history.pushState(null, "", a.hash);
      center(id, true);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
