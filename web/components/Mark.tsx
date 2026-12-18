// The Basera mark, in one colour: a roof held over a shelter, with a
// crescent moon cut out of it. A place to rest for the night.
const ROOF = "M2.6 9.6 L13 2 L23.4 9.6";
const BODY =
  "M13.574 5.602 L20.574 10.501 A1 1 0 0 1 21 11.321 V19 A2 2 0 0 1 19 21 H7 A2 2 0 0 1 5 19 V11.321 A1 1 0 0 1 5.426 10.501 L12.426 5.602 A1 1 0 0 1 13.574 5.602 Z M13.03 9.6 A4.6 4.6 0 1 0 17.28 16.12 A3.9 3.9 0 0 1 13.03 9.6 Z";

export function Mark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={(size * 22) / 26} viewBox="0 0 26 22" aria-hidden="true">
      <path
        d={ROOF}
        fill="none"
        stroke="var(--brand)"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d={BODY} fill="var(--brand)" fillRule="evenodd" />
    </svg>
  );
}
