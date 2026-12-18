"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./icons/Icon";

// How long the sheet takes to slide away. Matches sheet-out in nav.css.
const OUT_MS = 200;

// Bottom sheet on phones, 16px top corners. Full screen when asked. It slides
// up, and closes from its X, a tap outside it or the Escape key.
export function Sheet({
  open,
  onClose,
  label,
  full = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  full?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // The content stays until the sheet has slid away.
  const [shown, setShown] = useState(open);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.removeAttribute("data-closing");
      setShown(true);
      d.showModal();
      return;
    }
    if (!open && d.open) {
      // Play the slide out first, then really close.
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      d.setAttribute("data-closing", "");
      const t = window.setTimeout(
        () => {
          d.removeAttribute("data-closing");
          d.close();
          setShown(false);
        },
        still ? 0 : OUT_MS,
      );
      return () => window.clearTimeout(t);
    }
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      // Escape asks to close, so the sheet can slide away like any other close.
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
      // A tap on the dimmed page lands on the dialog itself, not its content.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`sheet m-0 mt-auto w-full max-w-none bg-surface p-0 text-text backdrop:bg-[rgba(16,17,20,0.4)] ${
        full ? "h-full max-h-none" : "max-h-[85vh] rounded-t-sheet border-t border-line"
      }`}
    >
      <div className="mx-auto flex max-w-[560px] flex-col gap-4 p-4 pt-2">
        <div className="relative flex h-9 items-center justify-center">
          {!full && <span aria-hidden="true" className="h-1 w-9 rounded-full bg-line-strong" />}
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="absolute right-[-6px] grid size-9 place-items-center rounded-full text-text-2 transition-[background-color,color,transform] duration-150 hover:bg-surface-sunken hover:text-text active:scale-[0.94]"
          >
            <Icon name="close" size={20} />
          </button>
        </div>
        {(open || shown) && children}
      </div>
    </dialog>
  );
}
