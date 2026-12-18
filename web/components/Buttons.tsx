import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const base =
  "group inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 py-2 text-left type-body font-[500] transition-[background-color,border-color,box-shadow,transform] duration-[160ms] ease-basera disabled:cursor-not-allowed disabled:opacity-60";
const primary = `${base} bg-brand text-on-brand shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_1px_2px_rgba(10,24,34,0.12)] hover:bg-brand-hover hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_0_0_4px_color-mix(in_srgb,var(--brand)_16%,transparent)] active:scale-[0.97]`;
const secondary = `${base} border border-line-strong bg-surface text-text shadow-xs hover:border-text-3 hover:bg-panel active:scale-[0.97]`;
const strong = `${base} bg-text text-bg hover:bg-text/85 active:scale-[0.97]`;

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode };

// One per screen.
export function PrimaryButton({ className = "", ...props }: Props) {
  return <button className={`${primary} ${className}`} {...props} />;
}

export function PrimaryLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={`${primary} ${className}`}>
      {children}
    </Link>
  );
}

export function SecondaryButton({ className = "", ...props }: Props) {
  return <button className={`${secondary} ${className}`} {...props} />;
}

export function SecondaryLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={`${secondary} ${className}`}>
      {children}
    </Link>
  );
}

// The dark button for the second most important action, such as the replay.
export function StrongLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={`${strong} ${className}`}>
      {children}
    </Link>
  );
}
