import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 py-2 text-left type-body font-[500] transition-colors duration-[120ms] ease-basera disabled:cursor-not-allowed disabled:opacity-60";
const primary = `${base} bg-ember text-on-ember hover:bg-ember-hover`;
const secondary = `${base} border border-line-strong bg-surface text-text hover:bg-surface-sunken`;

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode };

// One per screen.
export function PrimaryButton({ className = "", ...props }: Props) {
  return <button className={`${primary} ${className}`} {...props} />;
}

export function PrimaryLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={primary}>
      {children}
    </Link>
  );
}

export function SecondaryButton({ className = "", ...props }: Props) {
  return <button className={`${secondary} ${className}`} {...props} />;
}

// Hindi line above the English one, as on every public button.
export function TwoLine({ hi, en }: { hi: string; en: string }) {
  return (
    <span className="flex flex-col">
      <span lang="hi">{hi}</span>
      <span className="type-body-sm opacity-90">{en}</span>
    </span>
  );
}
