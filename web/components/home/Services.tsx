"use client";

import type { CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";
import { W } from "../T";
import { SERVICES, serviceById, type Service } from "./service-data";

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

// The AWS grid on the home page. Each card lights up in its service's colour.
export function ServicesGrid() {
  const still = useReducedMotion();
  return (
    <ul className="grid grid-cols-4 gap-4 max-lg:grid-cols-2 max-sm:gap-3">
      {SERVICES.map((s, i) => (
        <motion.li
          key={s.id}
          initial={still ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{
            duration: 0.5,
            delay: (i % 4) * 0.06 + Math.floor(i / 4) * 0.1,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={tint(s)}
          className="group card relative flex flex-col gap-4 overflow-hidden p-6 max-sm:gap-3 max-sm:p-4 transition-[border-color,box-shadow] duration-200 ease-basera hover:border-[color-mix(in_srgb,var(--svc)_40%,transparent)] hover:shadow-[var(--highlight),0_16px_40px_-20px_color-mix(in_srgb,var(--svc)_45%,transparent)]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 size-40 rounded-full bg-[var(--svc)] opacity-0 blur-[48px] transition-opacity duration-300 group-hover:opacity-[0.14]"
          />
          <ServiceLogo s={s} />
          <span className="flex flex-col gap-1">
            <span className="type-heading">{s.name}</span>
            <span className="type-body-sm text-text-2">
              <W w={s.role} />
            </span>
          </span>
          <span className="mt-auto font-mono text-[11px] leading-[14px] text-text-3">
            {s.proof}
          </span>
        </motion.li>
      ))}
    </ul>
  );
}

// A quiet row of the services under the product. Each logo takes its colour
// when hovered, and its name brightens.
export function LogoStrip() {
  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-2 gap-y-3">
      {SERVICES.map((s) => (
        <li key={s.id} style={tint(s)}>
          <span className="group flex h-11 items-center gap-2.5 rounded-full border border-transparent px-3.5 transition-[border-color,background-color] duration-200 ease-basera hover:border-[color-mix(in_srgb,var(--svc)_35%,transparent)] hover:bg-[color-mix(in_srgb,var(--svc)_7%,transparent)]">
            <ServiceLogo s={s} size={20} />
            <span className="type-body-sm text-text-2 transition-colors duration-200 group-hover:text-text">
              {s.short}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
