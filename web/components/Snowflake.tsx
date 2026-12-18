// A six armed snow crystal, drawn as lines so it stays sharp at any size.
export function Snowflake({ size = 24, className = "" }: { size?: number; className?: string }) {
  const arm = "M12 12V2.5 M12 6.2 9.6 3.8 M12 6.2 14.4 3.8 M12 9 10.3 7.3 M12 9 13.7 7.3";
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.1}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <path key={a} d={arm} transform={`rotate(${a} 12 12)`} />
      ))}
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}
