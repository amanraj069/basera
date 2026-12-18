"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

// Line drawings of how a night works. One stroke weight, one label voice,
// real words, no invented numbers. Lines draw once when seen, and at most one
// slow loop runs per drawing. Still when reduced motion is on.

const EASE = [0.22, 1, 0.36, 1] as const;
const SEEN = { once: true, margin: "-60px" } as const;

const TEXT = "var(--text)";
const TEXT_2 = "var(--text-2)";
const TEXT_3 = "var(--text-3)";
const LINE = "var(--line-strong)";
const BRAND = "var(--brand)";

function Canvas({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 440 240"
      fill="none"
      aria-hidden="true"
      className="block h-auto w-full overflow-visible"
    >
      {children}
    </svg>
  );
}

// A small label in both languages. English in mono capitals, Hindi in the text face.
function Label({
  x,
  y,
  en,
  hi,
  anchor = "start",
  tone = TEXT_3,
  size = 8.5,
}: {
  x: number;
  y: number;
  en: string;
  hi: string;
  anchor?: "start" | "middle" | "end";
  tone?: string;
  size?: number;
}) {
  return (
    <>
      <text
        data-l="en"
        x={x}
        y={y}
        textAnchor={anchor}
        fontSize={size}
        fill={tone}
        letterSpacing={1.1}
        className="font-mono uppercase"
      >
        {en}
      </text>
      <text
        data-l="hi"
        lang="hi"
        x={x}
        y={y}
        textAnchor={anchor}
        fontSize={size + 2}
        fill={tone}
        className="font-sans"
      >
        {hi}
      </text>
    </>
  );
}

function Title({
  x,
  y,
  en,
  hi,
  anchor = "start",
  tone = TEXT,
}: {
  x: number;
  y: number;
  en: string;
  hi: string;
  anchor?: "start" | "middle" | "end";
  tone?: string;
}) {
  return (
    <>
      <text
        data-l="en"
        x={x}
        y={y}
        textAnchor={anchor}
        fontSize={11.5}
        fontWeight={600}
        fill={tone}
        letterSpacing={-0.2}
      >
        {en}
      </text>
      <text
        data-l="hi"
        lang="hi"
        x={x}
        y={y}
        textAnchor={anchor}
        fontSize={12}
        fontWeight={600}
        fill={tone}
      >
        {hi}
      </text>
    </>
  );
}

// A box on the drawing: a hairline edge on the card surface.
function Box({
  x,
  y,
  w,
  h,
  stroke = LINE,
  fill = "var(--surface)",
  dashed = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  stroke?: string;
  fill?: string;
  dashed?: boolean;
}) {
  return (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx={8}
      fill={fill}
      stroke={stroke}
      strokeWidth={1}
      strokeDasharray={dashed ? "3 3" : undefined}
    />
  );
}

// A wire that draws itself once when the drawing comes into view.
function Wire({
  d,
  stroke = LINE,
  width = 1,
  delay = 0,
  dashed = false,
}: {
  d: string;
  stroke?: string;
  width?: number;
  delay?: number;
  dashed?: boolean;
}) {
  const still = useReducedMotion();
  if (dashed || still) {
    return (
      <path
        d={d}
        stroke={stroke}
        strokeWidth={width}
        strokeDasharray={dashed ? "3 4" : undefined}
        strokeLinecap="round"
      />
    );
  }
  return (
    <motion.path
      d={d}
      stroke={stroke}
      strokeWidth={width}
      strokeLinecap="round"
      initial={{ pathLength: 0 }}
      whileInView={{ pathLength: 1 }}
      viewport={SEEN}
      transition={{ duration: 0.9, delay, ease: EASE }}
    />
  );
}

// A dot that travels along a wire on a slow loop.
function Packet({
  path,
  dur = 3.2,
  begin = 0,
  colour = BRAND,
}: {
  path: string;
  dur?: number;
  begin?: number;
  colour?: string;
}) {
  const still = useReducedMotion();
  if (still) return null;
  return (
    <circle r={3} fill={colour} opacity={0}>
      <animateMotion
        dur={`${dur}s`}
        begin={`${begin}s`}
        repeatCount="indefinite"
        path={path}
        keyPoints="0;1;1"
        keyTimes="0;0.55;1"
        calcMode="linear"
      />
      <animate
        attributeName="opacity"
        dur={`${dur}s`}
        begin={`${begin}s`}
        repeatCount="indefinite"
        values="0;1;1;0;0"
        keyTimes="0;0.08;0.5;0.58;1"
      />
    </circle>
  );
}

function Check({ x, y, delay }: { x: number; y: number; delay: number }) {
  const still = useReducedMotion();
  const body = (
    <>
      <circle cx={x} cy={y} r={8} fill="var(--sheltered-tint)" stroke="var(--sheltered)" />
      <path
        d={`M ${x - 3.4} ${y + 0.2} L ${x - 1} ${y + 2.6} L ${x + 3.6} ${y - 2.4}`}
        stroke="var(--sheltered)"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
  if (still) return <g>{body}</g>;
  return (
    <motion.g
      initial={{ opacity: 0, scale: 0.6 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={SEEN}
      transition={{ duration: 0.4, delay, ease: EASE }}
      style={{ transformOrigin: `${x}px ${y}px` }}
    >
      {body}
    </motion.g>
  );
}

// 01. Pins from passersby become one stop, sent to the nearest free bed.
export function PinVisual() {
  const pins = [
    [56, 62],
    [40, 120],
    [62, 178],
  ] as const;
  const toStop = pins.map(([x, y]) => `M ${x + 6} ${y} C ${x + 60} ${y} 104 120 150 120`);
  const toFirst = "M 250 120 C 282 120 278 66 304 66";
  const toNext = "M 250 120 C 282 120 278 174 304 174";
  return (
    <Canvas>
      {pins.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={10} fill={BRAND} fillOpacity={0.1} />
          <circle cx={x} cy={y} r={4} fill={BRAND} />
        </g>
      ))}
      <Label x={48} y={222} en="Pins" hi="पिन" anchor="middle" />
      {toStop.map((d, i) => (
        <Wire key={d} d={d} delay={i * 0.08} />
      ))}
      <Box x={150} y={98} w={100} h={44} />
      <Title x={200} y={117} en="One stop" hi="एक स्टॉप" anchor="middle" />
      <Label x={200} y={131} en="Grouped" hi="समूह में" anchor="middle" />
      <Wire d={toFirst} stroke={BRAND} width={1.5} delay={0.35} />
      <Wire d={toNext} dashed />
      <Box x={304} y={44} w={128} h={44} stroke={BRAND} />
      <Title x={316} y={63} en="Shelter A" hi="आश्रय A" />
      <Label x={316} y={77} en="Nearest free bed" hi="सबसे पास खाली बिस्तर" />
      <Box x={304} y={152} w={128} h={44} dashed />
      <Title x={316} y={171} en="Shelter B" hi="आश्रय B" tone={TEXT_2} />
      <Label x={316} y={185} en="Next by drive" hi="गाड़ी से अगला" />
      <Packet path={`${toStop[1]} L 250 120 ${toFirst.slice(10)}`} dur={4} />
    </Canvas>
  );
}

// 02. Every wait has a timeout. Silence reroutes, then escalates.
export function TimeoutVisual() {
  const still = useReducedMotion();
  const C = { x: 196, y: 120, r: 34 };
  const ring = `M ${C.x} ${C.y - C.r} a ${C.r} ${C.r} 0 1 1 -0.01 0`;
  const toBed = "M 230 120 C 266 120 270 50 306 50";
  const toNext = "M 230 120 L 306 120";
  const toOfficer = "M 230 120 C 266 120 270 190 306 190";
  return (
    <Canvas>
      <Box x={16} y={98} w={96} h={44} />
      <Title x={64} y={117} en="Van arrives" hi="वैन पहुँची" anchor="middle" />
      <Label x={64} y={131} en="At shelter" hi="आश्रय पर" anchor="middle" />
      <Wire d="M 112 120 L 162 120" />
      <circle
        cx={C.x}
        cy={C.y}
        r={C.r}
        fill="var(--surface)"
        stroke="var(--line)"
        strokeWidth={4}
      />
      {still ? (
        <path d={ring} stroke={BRAND} strokeWidth={4} strokeLinecap="round" />
      ) : (
        <motion.path
          d={ring}
          stroke={BRAND}
          strokeWidth={4}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: [0, 1, 1] }}
          transition={{ duration: 5, times: [0, 0.7, 1], repeat: Infinity, ease: "linear" }}
        />
      )}
      <text
        x={C.x}
        y={C.y + 3}
        textAnchor="middle"
        fontSize={17}
        fontWeight={500}
        fill={TEXT}
        className="font-mono"
      >
        45
      </text>
      <Label x={C.x} y={C.y + 16} en="Min" hi="मिनट" anchor="middle" />
      <Label x={C.x} y={C.y - 46} en="Caretaker confirms" hi="देखभालकर्ता पुष्टि" anchor="middle" />
      <Wire d={toBed} stroke="var(--sheltered)" width={1.5} delay={0.2} />
      <Wire d={toNext} delay={0.3} />
      <Wire d={toOfficer} dashed stroke="var(--escalated)" />
      <Box x={306} y={28} w={126} h={44} stroke="var(--sheltered)" />
      <Title x={318} y={47} en="Bed given" hi="बिस्तर दिया" tone="var(--sheltered)" />
      <Label x={318} y={61} en="Counted" hi="गिना गया" />
      <Box x={306} y={98} w={126} h={44} />
      <Title x={318} y={117} en="Next shelter" hi="अगला आश्रय" />
      <Label x={318} y={131} en="If silent" hi="चुप्पी पर" />
      <Box x={306} y={168} w={126} h={44} stroke="var(--escalated)" dashed />
      <Title x={318} y={187} en="Night officer" hi="रात का अफ़सर" tone="var(--escalated)" />
      <Label x={318} y={201} en="Email, 2 misses" hi="2 बार चूके तो ईमेल" />
      <Packet path={toNext} dur={5} begin={2.4} colour={TEXT_2} />
    </Canvas>
  );
}

// 03. The Hindi briefing is checked number by number against the plan.
export function BriefingVisual() {
  const still = useReducedMotion();
  const rows = [
    { en: "Van", hi: "वैन" },
    { en: "Stop order", hi: "स्टॉप क्रम" },
    { en: "Head count", hi: "लोगों की गिनती" },
    { en: "Revisit time", hi: "दोबारा जाने का समय" },
  ];
  const bars = [10, 18, 26, 14, 30, 22, 12, 26, 18, 8, 20, 28, 16, 10];
  return (
    <Canvas>
      <Box x={16} y={24} w={150} h={192} />
      <Title x={30} y={46} en="Tonight's plan" hi="आज रात की योजना" />
      {rows.map((r, i) => (
        <g key={r.en}>
          <Label x={30} y={80 + i * 34} en={r.en} hi={r.hi} />
          <rect x={30} y={86 + i * 34} width={56 + (i % 2) * 30} height={5} rx={2.5} fill={LINE} />
          <Wire d={`M 166 ${86 + i * 34} L 206 ${86 + i * 34}`} delay={0.2 + i * 0.12} />
          <Wire d={`M 234 ${86 + i * 34} L 274 ${86 + i * 34}`} delay={0.3 + i * 0.12} />
          <Check x={220} y={86 + i * 34} delay={0.5 + i * 0.18} />
        </g>
      ))}
      <Box x={274} y={24} w={150} h={192} />
      <Title x={288} y={46} en="Hindi briefing" hi="हिंदी ब्रीफ़िंग" />
      <g>
        {bars.map((h, i) =>
          still ? (
            <rect key={i} x={290 + i * 9} y={78 - h / 2} width={4} height={h} rx={2} fill={BRAND} />
          ) : (
            <motion.rect
              key={i}
              x={290 + i * 9}
              width={4}
              rx={2}
              fill={BRAND}
              animate={{
                height: [h * 0.4, h, h * 0.55],
                y: [78 - h * 0.2, 78 - h / 2, 78 - h * 0.275],
              }}
              transition={{
                duration: 1.4,
                repeat: Infinity,
                repeatType: "mirror",
                delay: i * 0.06,
                ease: "easeInOut",
              }}
            />
          ),
        )}
      </g>
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={288}
          y={114 + i * 22}
          width={[118, 96, 110, 70][i]}
          height={5}
          rx={2.5}
          fill={LINE}
        />
      ))}
      <Label
        x={220}
        y={234}
        en="Every number checked by code"
        hi="हर संख्या कोड से जाँची"
        anchor="middle"
      />
    </Canvas>
  );
}

// 04. Only the caretaker's tap counts someone as sheltered.
export function CountVisual() {
  const still = useReducedMotion();
  const toShelter = "M 116 92 L 176 92";
  const toCount = "M 280 92 L 322 92";
  const toMedical = "M 66 114 L 66 150";
  return (
    <Canvas>
      <Box x={16} y={70} w={100} h={44} />
      <Title x={66} y={89} en="Picked up" hi="गाड़ी में" anchor="middle" />
      <Label x={66} y={103} en="Not yet safe" hi="अभी सुरक्षित नहीं" anchor="middle" />
      <Wire d={toShelter} />
      <Box x={176} y={56} w={104} h={72} />
      <Label x={228} y={74} en="Caretaker" hi="देखभालकर्ता" anchor="middle" />
      <g>
        {!still && (
          <motion.rect
            x={188}
            y={84}
            width={80}
            height={30}
            rx={7}
            fill="var(--sheltered)"
            animate={{ opacity: [0.18, 0.18, 0.45, 0.18] }}
            transition={{ duration: 4, times: [0, 0.45, 0.55, 1], repeat: Infinity }}
            style={{ filter: "blur(6px)" }}
          />
        )}
        <rect x={188} y={84} width={80} height={30} rx={7} fill="var(--sheltered)" />
        <Title
          x={228}
          y={103}
          en="Bed given"
          hi="बिस्तर दिया"
          anchor="middle"
          tone="var(--on-state)"
        />
      </g>
      <Wire d={toCount} stroke="var(--sheltered)" width={1.5} delay={0.3} />
      <Box x={322} y={62} w={104} h={60} stroke="var(--sheltered)" />
      <Title x={334} y={82} en="Sheltered" hi="आश्रय में" tone="var(--sheltered)" />
      <rect x={334} y={98} width={80} height={6} rx={3} fill="var(--sheltered-tint)" />
      {still ? (
        <rect x={334} y={98} width={56} height={6} rx={3} fill="var(--sheltered)" />
      ) : (
        <motion.rect
          x={334}
          y={98}
          height={6}
          rx={3}
          fill="var(--sheltered)"
          animate={{ width: [36, 36, 56, 56] }}
          transition={{ duration: 4, times: [0, 0.55, 0.65, 1], repeat: Infinity, ease: EASE }}
        />
      )}
      <Wire d={toMedical} dashed stroke="var(--escalated)" />
      <Box x={16} y={150} w={180} h={44} stroke="var(--escalated)" dashed />
      <Title x={28} y={169} en="Medical handoff" hi="मेडिकल मदद" tone="var(--escalated)" />
      <Label x={28} y={183} en="Never counted as sheltered" hi="आश्रय में कभी नहीं गिना" />
      <Packet path={`${toShelter} M 280 92 L 322 92`} dur={4} />
    </Canvas>
  );
}
