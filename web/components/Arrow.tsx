// A small arrow that steps forward when its link or button is hovered.
export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 16 16"
      className={`shrink-0 transition-transform duration-200 ease-basera group-hover:translate-x-[3px] ${className}`}
    >
      <path
        d="M3 8h9.5M8.5 4 12.5 8l-4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
