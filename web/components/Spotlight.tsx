"use client";

import type { CSSProperties, ReactNode } from "react";
import SpotlightCard from "./bits/SpotlightCard";

// A card with a hairline edge and a soft light that follows the cursor.
export function Spotlight({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <SpotlightCard
      theme="light"
      spotlightColor="var(--brand)"
      intensity={0.45}
      borderGlow={1}
      spotlightSize={280}
      proximity={40}
      className={`rounded-panel p-0! ${className}`}
      style={
        {
          "--spotlight-card-surface": "var(--surface)",
          "--spotlight-card-border": "var(--line)",
          "--spotlight-card-shadow": "var(--highlight), var(--sh-xs)",
        } as CSSProperties
      }
    >
      {children}
    </SpotlightCard>
  );
}
