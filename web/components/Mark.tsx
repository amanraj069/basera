// The Basera mark: a roof over a bed.
export function Mark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={(size * 22) / 26} viewBox="0 0 26 22" aria-hidden="true">
      <path
        d="M2 11 L13 2 L24 11"
        fill="none"
        stroke="var(--brand)"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="6" y="12" width="14" height="8" rx="2" fill="var(--text)" />
    </svg>
  );
}
