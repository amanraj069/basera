import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type Size = "sm" | "md" | "lg";
export type Variant = "primary" | "secondary" | "ghost" | "frame-primary" | "frame-secondary";

const SIZE: Record<Size, string> = {
  sm: "h-9 px-3 type-label",
  md: "h-11 px-5 type-button",
  lg: "h-12 px-6 type-button",
};

const VARIANT: Record<Variant, string> = {
  primary:
    "bg-primary text-on-primary shadow-[var(--highlight),var(--sh-xs)] hover:bg-primary-hover",
  secondary:
    "border border-line bg-surface text-text shadow-[var(--highlight),var(--sh-xs)] hover:border-line-strong",
  ghost: "text-text-2 hover:text-text hover:bg-[color-mix(in_srgb,var(--text)_6%,transparent)]",
  "frame-primary":
    "bg-on-frame text-frame shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] hover:bg-white",
  "frame-secondary":
    "border border-frame-line bg-white/[0.04] text-on-frame hover:border-white/20 hover:bg-white/[0.07]",
};

// One shape for every button: radius 8, a 6px icon gap, a centred label.
export function buttonClass(variant: Variant = "primary", size: Size = "md") {
  return `group inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-control font-sans font-[500] transition-[background-color,border-color,color,transform] duration-150 ease-basera active:scale-[0.97] active:duration-100 disabled:pointer-events-none disabled:opacity-40 ${SIZE[size]} ${VARIANT[variant]}`;
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  size?: Size;
  variant?: Variant;
};

export function Button({ className = "", size = "md", variant = "primary", ...props }: Props) {
  return <button className={`${buttonClass(variant, size)} ${className}`} {...props} />;
}

type LinkProps = { href: string; children: ReactNode; className?: string; size?: Size };

export function ButtonLink({
  href,
  children,
  className = "",
  size = "md",
  variant = "primary",
}: LinkProps & { variant?: Variant }) {
  return (
    <Link href={href} className={`${buttonClass(variant, size)} ${className}`}>
      {children}
    </Link>
  );
}

// One primary per screen.
export function PrimaryButton(props: Omit<Props, "variant">) {
  return <Button variant="primary" {...props} />;
}
export function PrimaryLink(props: LinkProps) {
  return <ButtonLink variant="primary" {...props} />;
}
export function SecondaryButton(props: Omit<Props, "variant">) {
  return <Button variant="secondary" {...props} />;
}
export function SecondaryLink(props: LinkProps) {
  return <ButtonLink variant="secondary" {...props} />;
}
export const StrongLink = SecondaryLink;

// A 14px spinner for the icon slot while a button waits.
export function Spinner() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 16 16"
      className="animate-spin motion-reduce:animate-none"
    >
      <circle
        cx="8"
        cy="8"
        r="6"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="2"
      />
      <path
        d="M14 8a6 6 0 0 0-6-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
