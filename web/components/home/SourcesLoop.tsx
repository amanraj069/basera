"use client";

import LogoLoop from "../bits/LogoLoop";

const SOURCES = [
  "Delhi shelter board pages",
  "Open-Meteo",
  "OpenStreetMap",
  "Amazon Location",
  "AWS Step Functions",
  "Amazon Bedrock",
  "Amazon Polly",
  "DynamoDB",
];

// The data and services Basera is built on, as plain names. No logos and
// no partners implied.
export function SourcesLoop() {
  return (
    <LogoLoop
      logos={SOURCES.map((s) => ({
        node: (
          <span className="text-[17px] font-[500] tracking-[-0.01em] whitespace-nowrap">{s}</span>
        ),
        title: s,
      }))}
      speed={36}
      gap={56}
      logoHeight={24}
      fadeOut
      draggable={false}
      intro={false}
      ariaLabel="Data and services Basera is built on"
      className="text-text-3"
    />
  );
}
