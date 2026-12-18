import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 py-2 text-left type-body font-[500] transition-colors duration-[120ms] ease-basera disabled:cursor-not-allowed disabled:opacity-60";
const primary = `${base} bg-brand text-on-brand hover:bg-brand-hover`;
const secondary = `${base} bg-panel text-text hover:bg-surface-sunken`;
const strong = `${base} bg-text text-bg hover:bg-text/85`;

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
