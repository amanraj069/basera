"use client";

import type { CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";
import { W } from "../T";
import { serviceById, type Service } from "./service-data";

const tint = (s: Service) => ({ ["--svc" as string]: s.colour }) as CSSProperties;

// The official logo, grey at rest and in its own colour when its card is hovered.
export function ServiceLogo({ s, size = 40 }: { s: Service; size?: 20 | 40 }) {
  return (
    <img
      src={`/services/${s.id}.png`}
      alt=""
      width={size}
      height={size}
      className={`shrink-0 grayscale-[1] opacity-70 transition-[filter,opacity] duration-200 ease-basera group-hover:grayscale-0 group-hover:opacity-100 ${
        size === 20 ? "rounded-[4px]" : "rounded-[8px]"
      }`}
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
            <ServiceLogo s={s} size={20} />
            {s.short}
          </span>
        );
      })}
    </span>
  );
}

// One service: its logo, its name and what it does here. A soft surface
// with no hard edge, lit in the service's colour when hovered.
function ServiceCard({ s, i }: { s: Service; i: number }) {
  const still = useReducedMotion();
  return (
    <motion.li
      initial={still ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{
        duration: 0.5,
        delay: (i % 4) * 0.06 + Math.floor(i / 4) * 0.12,
        ease: [0.22, 1, 0.36, 1],
      }}
      style={tint(s)}
      className="group relative flex min-w-0 items-center gap-3.5 overflow-hidden rounded-panel bg-surface px-4 py-3.5 shadow-[0_0_0_1px_color-mix(in_srgb,var(--line)_70%,transparent),0_1px_2px_rgba(13,19,24,0.04)] transition-shadow duration-200 ease-basera hover:shadow-[0_0_0_1px_color-mix(in_srgb,var(--svc)_40%,transparent),0_12px_32px_-16px_color-mix(in_srgb,var(--svc)_50%,transparent)]"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -left-10 size-28 rounded-full bg-[var(--svc)] opacity-0 blur-[40px] transition-opacity duration-300 group-hover:opacity-[0.14]"
      />
      <ServiceLogo s={s} />
      <span className="flex min-w-0 flex-col">
        <span className="type-label">{s.name}</span>
        <span className="type-body-sm text-text-2">
          <W w={s.role} />
        </span>
      </span>
    </motion.li>
  );
}

// Every AWS service the night runs on, all eight in view: two rows of four
// on a wide screen, then two columns, then one on a phone.
// The order keeps services of the same colour apart, in four columns and in two.
const GRID_ORDER = [
  "step-functions",
  "bedrock",
  "s3",
  "cloudwatch",
  "polly",
  "location",
  "sns",
  "dynamodb",
];

export function ServiceGrid() {
  return (
    <ul className="grid grid-cols-4 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
      {GRID_ORDER.map(serviceById).map((s, i) => (
        <ServiceCard key={s.id} s={s} i={i} />
      ))}
    </ul>
  );
}
