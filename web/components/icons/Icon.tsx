import { useId, type ReactNode } from "react";

// Basera line: one hand for every icon. A 24 grid with 2 units of padding,
// a true 1.5px round stroke at every size, and at most one solid shape,
// which is always the subject. Roofs use the Mark's pitch.

const SOLID = "var(--icon-solid, currentColor)";

function Solid(props: React.SVGProps<SVGPathElement>) {
  return <path fill={SOLID} stroke="none" {...props} />;
}
function SolidRound(props: React.SVGProps<SVGPathElement>) {
  return <path fill={SOLID} stroke={SOLID} {...props} />;
}
function Dot({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return <circle cx={cx} cy={cy} r={r} fill={SOLID} stroke="none" />;
}

type Glyph = { body: ReactNode; knock?: string };

const ICONS = {
  // Places, roles and things. Roles are drawn as what they hold.
  shelter: {
    body: (
      <>
        <path d="M3 11.5 12 4l9 7.5" />
        <path d="M5.5 10v8.5A1.5 1.5 0 0 0 7 20h10a1.5 1.5 0 0 0 1.5-1.5V10" />
        <rect x="8.5" y="14.5" width="7" height="3" rx="1" fill={SOLID} stroke="none" />
      </>
    ),
  },
  bed: {
    body: (
      <>
        <path d="M4 6.5V19" />
        <path d="M4 12h14.5a1.5 1.5 0 0 1 1.5 1.5V16H4" />
        <path d="M20 16v3" />
        <rect x="6" y="9" width="4.5" height="3" rx="1" fill={SOLID} stroke="none" />
      </>
    ),
  },
  pin: {
    body: (
      <>
        <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
        <Dot cx={12} cy={10} r={2.5} />
      </>
    ),
  },
  "pin-rounded": {
    body: (
      <>
        <circle cx="12" cy="12" r="9.5" strokeDasharray="2 2.5" />
        <path d="M12 16.5s-3.5-3-3.5-6a3.5 3.5 0 0 1 7 0c0 3-3.5 6-3.5 6Z" />
        <Dot cx={12} cy={10.5} r={1.25} />
      </>
    ),
  },
  locate: {
    body: (
      <>
        <circle cx="12" cy="12" r="6" />
        <path d="M12 2.5v3.5M12 18v3.5M2.5 12H6M18 12h3.5" />
        <Dot cx={12} cy={12} r={1.75} />
      </>
    ),
  },
  // Two folded blankets, the lower one solid.
  blanket: {
    body: (
      <>
        <rect x="4.5" y="5.5" width="15" height="6" rx="3" />
        <path d="M15.5 5.5v6" />
        <rect x="3.5" y="12.5" width="17" height="6" rx="3" fill={SOLID} stroke={SOLID} />
      </>
    ),
  },
  people: {
    body: (
      <>
        <Dot cx={9} cy={8.5} r={3} />
        <path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
        <circle cx="16.5" cy="7" r="2.5" />
        <path d="M16 12.5a5 5 0 0 1 5 5" />
      </>
    ),
  },
  passerby: {
    body: (
      <>
        <path d="M12 15s-4.5-3.8-4.5-7.5a4.5 4.5 0 0 1 9 0c0 3.7-4.5 7.5-4.5 7.5Z" />
        <Dot cx={12} cy={7.5} r={1.5} />
        <path d="M4.5 20h3M10.5 20h3M16.5 20h3" />
      </>
    ),
  },
  officer: {
    body: (
      <>
        <rect x="5" y="4" width="14" height="17" rx="2.5" />
        <rect x="9" y="2.5" width="6" height="3" rx="1" fill={SOLID} stroke="none" />
        <path d="M8.5 10h7M8.5 15l2 2 4-4" />
      </>
    ),
  },
  van: {
    body: (
      <>
        <path d="M5 17H3.5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1H15l4.5 5h.5a1.5 1.5 0 0 1 1.5 1.5V16a1 1 0 0 1-1 1h-1M9 17h6" />
        <path d="M15 7v5h4.5" />
        <circle cx="7" cy="17.5" r="2" />
        <circle cx="17" cy="17.5" r="2" />
        <rect x="6.5" y="3.5" width="4" height="2" rx="1" fill={SOLID} stroke="none" />
      </>
    ),
  },
  caretaker: {
    body: (
      <>
        <path d="M3 11 12 3.5l9 7.5" />
        <path d="M7.5 20.5V14a4.5 4.5 0 0 1 9 0v6.5M4.5 20.5h15" />
        <Dot cx={14} cy={16} r={1} />
      </>
    ),
  },
  lock: {
    body: (
      <>
        <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
        <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
        <Dot cx={12} cy={15.5} r={1.5} />
      </>
    ),
  },
  map: {
    body: <path d="m3 6.5 6-2.5 6 2.5 6-2.5v13.5L15 20l-6-2.5L3 20ZM9 4v13.5M15 6.5V20" />,
  },

  // Night and workflow.
  night: {
    body: (
      <>
        <Solid d="M10.98 6.02A6 6 0 1 0 17.33 13.42A5 5 0 0 1 10.98 6.02Z" />
        <path d="M2.5 20.5h19" />
      </>
    ),
  },
  timer: {
    body: (
      <>
        <circle cx="12" cy="13.5" r="7.5" />
        <path d="M10 2.75h4M12 2.75V6" />
        <Solid d="M12 13.5V9a4.5 4.5 0 0 1 4.5 4.5Z" />
      </>
    ),
  },
  plan: {
    body: (
      <>
        <circle cx="5" cy="19" r="1.75" />
        <path d="M7.5 17.5c3-1 3.5-4.5 6-6s3.5-2 4-3" strokeDasharray="0 3" />
        <rect x="16" y="3" width="5" height="5" rx="1.5" fill={SOLID} stroke="none" />
      </>
    ),
  },
  reroute: {
    body: (
      <>
        <path d="M12 21v-6M12 15 5.5 9.5M12 15l6.5-5.5" />
        <rect x="3" y="3" width="5" height="5" rx="1.5" />
        <path d="m3.75 7.25 3.5-3.5" />
        <rect x="16" y="3" width="5" height="5" rx="1.5" fill={SOLID} stroke="none" />
      </>
    ),
  },
  briefing: {
    body: (
      <>
        <path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9.5L5 20.5V17a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
        <path d="M8 9.5v2M10 8v5M12 7v7M14 8.5v4M16 9.5v2" />
      </>
    ),
  },
  speaker: {
    body: (
      <>
        <path d="M4 9h3l5-4v14l-5-4H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1Z" />
        <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
      </>
    ),
  },
  play: {
    body: <SolidRound d="M8 5.5v13l10.5-6.5Z" />,
  },
  pause: {
    body: (
      <>
        <rect x="6.5" y="5.5" width="3.5" height="13" rx="1" fill={SOLID} stroke="none" />
        <rect x="14" y="5.5" width="3.5" height="13" rx="1" fill={SOLID} stroke="none" />
      </>
    ),
  },
  revisit: {
    body: (
      <>
        <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
        <path d="M18 3.5v3.75h-3.75" />
        <path d="M12 12 14.5 9.5" />
        <Dot cx={12} cy={12} r={1.5} />
      </>
    ),
  },
  tally: {
    body: (
      <>
        <path d="M6 5v11M10 5v11M14 5v11M18 5v11" />
        <path d="M3.5 14 20.5 7" />
        <path d="M3 20h18" />
      </>
    ),
  },
  escalate: {
    body: (
      <>
        <rect x="2.5" y="8.5" width="15" height="11.5" rx="2" />
        <path d="m3 10 7 5 7-5" />
        <SolidRound d="M18.75 2.5 22 8h-6.5Z" />
      </>
    ),
  },

  // States. The solid takes the state colour through --icon-solid.
  sheltered: {
    body: (
      <>
        <path d="M3.5 11 12 4l8.5 7" />
        <rect x="8" y="12" width="8" height="8" rx="1.5" fill={SOLID} stroke="none" />
      </>
    ),
  },
  waiting: {
    body: (
      <>
        <path d="M6.5 3.5h11M6.5 20.5h11" />
        <path d="M7.5 3.5V6a4.5 4.5 0 0 0 2 3.75L12 12l2.5-2.25a4.5 4.5 0 0 0 2-3.75V3.5M7.5 20.5V18a4.5 4.5 0 0 1 2-3.75L12 12l2.5 2.25a4.5 4.5 0 0 1 2 3.75v2.5" />
        <Solid d="M9.25 6.25h5.5a2.75 2.75 0 0 1-1.2 2.2L12 9.8l-1.55-1.35a2.75 2.75 0 0 1-1.2-2.2Z" />
      </>
    ),
  },
  // A handset, for calling 112.
  phone: {
    body: (
      <path d="M5.2 4h3l1.6 4-2.1 1.4a11 11 0 0 0 6.9 6.9l1.4-2.1 4 1.6v3a1.6 1.6 0 0 1-1.7 1.6A16 16 0 0 1 3.6 5.7 1.6 1.6 0 0 1 5.2 4Z" />
    ),
  },
  medical: {
    body: (
      <>
        <path d="M9 3.5h6V9h5.5v6H15v5.5H9V15H3.5V9H9Z" />
        <Solid d="m12 9.5 2.5 2.5-2.5 2.5-2.5-2.5Z" />
      </>
    ),
  },
  "said-no": {
    body: (
      <>
        <path d="M4 4h11l5 5v11H4Z" />
        <path d="M15 4v5h5" />
        <path d="M7.5 13h9M7.5 16.5h9" />
      </>
    ),
  },
  "not-started": {
    body: <rect x="4" y="4" width="16" height="16" rx="2.5" strokeDasharray="0.01 3.2" />,
  },

  // Privacy.
  camera: {
    body: (
      <>
        <path d="M5 7h2.5L9 5h6l1.5 2H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" />
        <circle cx="12" cy="13" r="3" />
      </>
    ),
  },
  "no-photo": {
    body: (
      <>
        <path d="M5 7h2.5L9 5h6l1.5 2H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" />
        <circle cx="12" cy="13" r="3" />
      </>
    ),
    knock: "M3 3l18 18",
  },
  "gone-48h": {
    body: (
      <>
        <path d="M14 3H7a2 2 0 0 0-2 2v8" />
        <path d="M19 13V8" />
        <path d="M5 15.5V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3.5" strokeDasharray="2 2" />
        <Solid d="M14 3v3.5A1.5 1.5 0 0 0 15.5 8H19Z" />
      </>
    ),
  },
  shield: {
    body: (
      <>
        <path d="M12 3 19.5 6v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6Z" />
        <Dot cx={12} cy={11.5} r={2} />
      </>
    ),
  },

  // AWS services, drawn in house.
  "step-functions": {
    body: (
      <>
        <rect x="3" y="3" width="5" height="5" rx="1.5" />
        <rect x="3" y="16" width="5" height="5" rx="1.5" />
        <path d="M5.5 8v8M8 5.5h2.5a2 2 0 0 1 2 2V12M8 18.5h2.5a2 2 0 0 0 2-2V12M12.5 12H16" />
        <rect x="16" y="9.5" width="5" height="5" rx="1.5" fill={SOLID} stroke="none" />
      </>
    ),
  },
  location: {
    body: (
      <>
        <path d="M12 13.5s-4-3.4-4-6.5a4 4 0 0 1 8 0c0 3.1-4 6.5-4 6.5Z" />
        <Dot cx={12} cy={7} r={1.5} />
        <path d="M3.5 20.5c3-2.5 5.5-1 8.5-2.5s5-2.5 8.5-2" strokeDasharray="0 3" />
      </>
    ),
  },
  "bedrock-check": {
    body: (
      <>
        <path d="m12 2.5 4.5 5.5-4.5 6.5L7.5 8Z" />
        <Dot cx={12} cy={8} r={1.25} />
        <path d="m7 18.5 3 2.5 7-5.5" />
      </>
    ),
  },
  polly: {
    body: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <path d="M7 11v2M9.5 9v6M12 8v8M14.5 10v4M17 11v2" />
      </>
    ),
  },
  dynamodb: {
    body: (
      <>
        <ellipse cx="11" cy="5.5" rx="7" ry="2.5" />
        <path d="M4 5.5v12c0 1.4 3.1 2.5 7 2.5M18 5.5V10M4 11.5c0 1.4 3.1 2.5 7 2.5" />
        <circle cx="17.5" cy="17" r="4" />
        <path d="M17.5 15v2h1.5" />
      </>
    ),
  },
  cloudwatch: {
    body: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2.5" />
        <path d="M6 14h3l1.5-4 3 7 1.5-3H18" />
        <Dot cx={17.5} cy={7.5} r={1.5} />
      </>
    ),
  },

  // Interface.
  // A paper plane, for sending a report.
  send: { body: <path d="M20.5 3.5 3.5 10.6l6.8 3.1 3.1 6.8Zm0 0-10.2 10.2" /> },
  // A pencil, for correcting a number.
  edit: {
    body: (
      <path d="M14.5 5.5 18.5 9.5M4 20l1-4.5L15.8 4.7a1.5 1.5 0 0 1 2.1 0l1.4 1.4a1.5 1.5 0 0 1 0 2.1L8.5 19Z" />
    ),
  },
  // A door with an arrow leaving it, for signing out.
  "sign-out": {
    body: <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M14.5 8 19 12l-4.5 4M19 12H9" />,
  },
  "arrow-right": { body: <path d="M5 12h14M14.5 7.5 19 12l-4.5 4.5" /> },
  "arrow-up-right": { body: <path d="M7 17 17 7M9 7h8v8" /> },
  "chevron-down": { body: <path d="m7 10 5 5 5-5" /> },
  "chevron-right": { body: <path d="m10 6 6 6-6 6" /> },
  "chevron-left": { body: <path d="m14 6-6 6 6 6" /> },
  plus: { body: <path d="M12 5v14M5 12h14" /> },
  minus: { body: <path d="M5 12h14" /> },
  check: { body: <path d="M5 12.5 10 17l9-10" /> },
  close: { body: <path d="m6 6 12 12M18 6 6 18" /> },
  menu: { body: <path d="M4 8h16M4 16h10" /> },
  info: {
    body: (
      <>
        <circle cx="12" cy="12" r="9" />
        <Dot cx={12} cy={8} r={1.1} />
        <path d="M12 11.5v5" />
      </>
    ),
  },
  refresh: { body: <path d="M20 12a8 8 0 1 1-2.35-5.65M20 4v4.5h-4.5" /> },
  external: {
    body: <path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />,
  },
} satisfies Record<string, Glyph>;

export type IconName = keyof typeof ICONS;
export const ICON_NAMES = Object.keys(ICONS) as IconName[];

export function Icon({
  name,
  size = 20,
  title,
  className = "",
}: {
  name: IconName;
  size?: 16 | 20 | 24 | 48;
  title?: string;
  className?: string;
}) {
  const id = useId();
  const g: Glyph = ICONS[name];
  // Keep the line 1.5px on screen whatever the size.
  const stroke = (1.5 * 24) / size;
  const mask = g.knock ? `ico${id.replace(/:/g, "")}` : null;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      data-icon={name}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {mask && g.knock ? (
        <>
          <mask id={mask}>
            <rect width="24" height="24" fill="#fff" stroke="none" />
            <path d={g.knock} stroke="#000" strokeWidth={stroke * 3} />
          </mask>
          <g mask={`url(#${mask})`}>{g.body}</g>
          <path d={g.knock} />
        </>
      ) : (
        g.body
      )}
    </svg>
  );
}

// A 36px square that holds one 20px icon, for feature rows and the AWS grid.
export function IconTile({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <span
      className={`grid size-9 shrink-0 place-items-center rounded-tile border border-line bg-surface-sunken text-text-2 shadow-[var(--highlight)] ${className}`}
    >
      <Icon name={name} size={20} />
    </span>
  );
}
