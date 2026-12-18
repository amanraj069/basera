"use client";

import type { CSSProperties } from "react";
import { W } from "../T";
import { serviceById, type Service } from "./service-data";

const tint = (s: Service) => ({ ["--svc" as string]: s.colour }) as CSSProperties;

// The official logo. Grey at rest unless coloured is set, in its own colour
// when its card is hovered.
export function ServiceLogo({
  s,
  size = 40,
  coloured = false,
}: {
  s: Service;
  size?: 20 | 40;
  coloured?: boolean;
}) {
  return (
    <img
      src={`/services/${s.id}.png`}
      alt=""
      width={size}
      height={size}
      className={`shrink-0 transition-[filter,opacity,transform] duration-200 ease-basera group-hover:grayscale-0 group-hover:opacity-100 ${
        coloured ? "relative group-hover:scale-[1.06]" : "grayscale-[1] opacity-70"
      } ${size === 20 ? "rounded-[4px]" : "rounded-[8px]"}`}
    />
  );
}

// A small chip naming the services behind one step.
export function ServiceChips({ ids }: { ids: string[] }) {
  return (
    <span className="flex flex-wrap gap-2">
      {ids.map((id) => {
        const s = serviceById(id);
        return (
          <span
            key={id}
            style={tint(s)}
            className="group inline-flex h-8 items-center gap-2 rounded-control border border-line bg-surface pr-3 pl-1.5 font-mono text-[12px] text-text-2 transition-colors duration-200 hover:border-[color-mix(in_srgb,var(--svc)_45%,transparent)] hover:text-text"
          >
            <ServiceLogo s={s} size={20} coloured />
            {s.short}
          </span>
        );
      })}
    </span>
  );
}

// One service: its coloured logo, its name and what it does here. No edge
// at rest. On hover the whole card takes on the service's colour.
function ServiceCard({ s, hidden }: { s: Service; hidden?: boolean }) {
  return (
    <li
      aria-hidden={hidden || undefined}
      style={tint(s)}
      className="group relative flex w-[300px] shrink-0 items-center gap-3.5 rounded-panel bg-surface px-4 py-3.5 shadow-[0_1px_2px_rgba(13,19,24,0.05),0_4px_12px_-8px_rgba(13,19,24,0.08)] transition-[box-shadow,transform] duration-300 ease-basera hover:-translate-y-0.5 hover:shadow-[0_0_0_1px_color-mix(in_srgb,var(--svc)_28%,transparent),0_10px_22px_-14px_color-mix(in_srgb,var(--svc)_60%,transparent)] max-sm:w-[264px]"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-panel bg-[radial-gradient(120%_140%_at_0%_50%,color-mix(in_srgb,var(--svc)_7%,transparent),transparent_60%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />
      <ServiceLogo s={s} coloured />
      <span className="relative flex min-w-0 flex-col">
        <span className="type-label">{s.name}</span>
        <span className="type-body-sm text-text-2 transition-colors duration-300 group-hover:text-text">
          <W w={s.role} />
        </span>
      </span>
    </li>
  );
}

// Two rows, four services each, so no two of one colour meet, even where a
// row wraps around.
const ROWS: [string[], string[]] = [
  ["step-functions", "bedrock", "cloudwatch", "s3"],
  ["polly", "sns", "dynamodb", "location"],
];

// One endless row. Each half holds the row twice so the track is always
// wider than the screen, and moving by half loops without a seam.
function MarqueeRow({ ids, reverse }: { ids: string[]; reverse?: boolean }) {
  const half = [...ids, ...ids].map(serviceById);
  return (
    <div className="group/mq overflow-hidden py-8 motion-reduce:overflow-x-auto">
      <ul
        className={`marquee flex w-max gap-4 group-hover/mq:[animation-play-state:paused] ${reverse ? "marquee-reverse" : ""}`}
      >
        {half.map((s, i) => (
          <ServiceCard key={`a${i}`} s={s} hidden={i >= ids.length} />
        ))}
        {half.map((s, i) => (
          <ServiceCard key={`b${i}`} s={s} hidden />
        ))}
      </ul>
    </div>
  );
}

// Every AWS service the night runs on, in two rows drifting opposite ways.
// Hovering a row stops it so a card can be read.
export function ServiceMarquee() {
  return (
    <div className="-my-8 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
      <MarqueeRow ids={ROWS[0]} />
      <div className="-mt-12">
        <MarqueeRow ids={ROWS[1]} reverse />
      </div>
    </div>
  );
}
