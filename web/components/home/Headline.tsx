"use client";

import BlurText from "../bits/BlurText";

const Part = ({ text, tone = "" }: { text: string; tone?: string }) => (
  <BlurText
    text={text}
    trigger="load"
    delay={70}
    stepDuration={0.32}
    blur={8}
    distance={18}
    direction="bottom"
    className={`justify-center ${tone}`}
  />
);

// The hero headline, revealed word by word in the picked language.
export function Headline() {
  return (
    <h1 className="type-hero mx-auto max-w-[17ch] text-center text-on-frame">
      <span data-l="en" className="block">
        <Part text="Find the free bed" />
        <Part text="before the cold finds them." tone="text-on-frame-2" />
      </span>
      <span data-l="hi" lang="hi" className="block">
        <Part text="खाली बिस्तर ढूँढिए," />
        <Part text="ठंड के पहुँचने से पहले।" tone="text-on-frame-2" />
      </span>
    </h1>
  );
}
