"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Bottom sheet on phones, 16px top corners. Full screen when asked.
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
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      className={`m-0 mt-auto w-full max-w-none bg-surface p-0 text-text backdrop:bg-[rgba(16,17,20,0.4)] ${
        full ? "h-full max-h-none" : "max-h-[85vh] rounded-t-sheet border-t border-line"
      }`}
    >
      {open && <div className="mx-auto flex max-w-[560px] flex-col gap-4 p-4">{children}</div>}
    </dialog>
  );
}
