"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { POINTS, BED_COUNT, SHELTER_COUNT } from "@/lib/shelter-map";
import { CONTAINER } from "../Page";
import { Arrow } from "../Arrow";
import { buttonClass } from "../Buttons";
import { RoleLinks } from "../Roles";
import { T } from "../T";
import { ReplayCard } from "./ReplayCard";

const EASE = [0.22, 1, 0.36, 1] as const;

// A fixed, seeded scatter, so the sky is the same on every visit.
function seeded(n: number, seed: number) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  return Array.from({ length: n }, () => ({ x: r() * 100, y: r() * 45, o: 0.15 + r() * 0.2 }));
}
const STARS = seeded(40, 7);

// The only scroll linked layer on the site: the far stars drift 24px.
function Sky() {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : 24]);
  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0">
      <motion.div style={{ y }} className="absolute inset-0">
        {STARS.map((s, i) => (
          <span
            key={i}
            className="absolute size-px rounded-full bg-glow"
            style={{ left: `${s.x}%`, top: `${s.y}%`, opacity: s.o }}
          />
        ))}
      </motion.div>
    </div>
  );
}

// Delhi's night shelters as a band of city lights. x is west to east, the
// band squashes north to south into 56px, brighter lights have more beds.
function Lights() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[220px]">
      <div className="absolute inset-x-0 bottom-0 h-[280px] bg-[linear-gradient(to_top,rgba(140,192,224,0.05),transparent)]" />
      <div className="absolute inset-x-0 bottom-0 h-[160px] bg-[linear-gradient(to_top,rgba(140,192,224,0.10),transparent)]" />
      <div className="absolute inset-x-6 bottom-12 h-14">
        {POINTS.map(([x, y, r], i) => {
          const size = r > 5.5 ? 3 : 2;
          return (
            <span
              key={i}
              className="light absolute rounded-full bg-glow"
              style={{
                left: `${(x / 560) * 100}%`,
                bottom: `${((596 - y) / 596) * 100}%`,
                width: size,
                height: size,
                opacity: Math.min(0.95, 0.35 + (r / 8) * 0.6),
                boxShadow: r > 4 ? "0 0 6px 1px rgba(207,230,245,0.45)" : undefined,
                animationDelay: `${Math.round((x / 560) * 700)}ms`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

function Headline() {
  const still = useReducedMotion();
  const line = (i: number) =>
    still
      ? {}
      : {
          initial: { opacity: 0, y: 12, filter: "blur(6px)" },
          animate: { opacity: 1, y: 0, filter: "blur(0px)" },
          transition: { duration: 0.7, delay: 0.06 + i * 0.08, ease: EASE },
        };
  const en = ["Find the free bed", "before the cold", "finds them."];
  const hi = ["खाली बिस्तर ढूँढिए,", "ठंड के पहुँचने", "से पहले।"];
  return (
    <h1 className="type-hero text-on-frame">
      <span className="t-fixed">
        <span data-l="en">
          {en.map((l, i) => (
            <motion.span key={l} className="block" {...line(i)}>
              {l}{" "}
            </motion.span>
          ))}
        </span>
        <span data-l="hi" lang="hi">
          {hi.map((l, i) => (
            <motion.span key={l} className="block" {...line(i)}>
              {l}{" "}
            </motion.span>
          ))}
        </span>
      </span>
    </h1>
  );
}

const fmt = new Intl.NumberFormat("en-IN");

export function Hero() {
  return (
    <div className="px-3 pt-3">
      <section
        aria-labelledby="hero-title"
        className="frame-scope relative mx-auto max-w-[1440px] overflow-hidden rounded-band border border-frame-line bg-frame shadow-window"
      >
        <Sky />
        <Lights />
        <div
          className={`${CONTAINER} relative grid min-h-[clamp(680px,calc(100svh-76px),780px)] grid-cols-[minmax(0,1fr)_560px] items-center gap-16 pt-[88px] pb-[160px] max-lg:grid-cols-1 max-lg:gap-12 max-lg:pt-16`}
        >
          <div id="hero-title" className="flex flex-col items-start">
            <p className="type-label inline-flex h-8 items-center gap-2.5 rounded-full border border-frame-line bg-white/[0.03] px-3.5 text-on-frame-2">
              <span className="size-1.5 rounded-full bg-glow" aria-hidden="true" />
              <T
                fixed
                en={`Delhi · ${SHELTER_COUNT} night shelters · ${fmt.format(BED_COUNT)} beds`}
                hi={`दिल्ली · ${SHELTER_COUNT} रैन बसेरे · ${fmt.format(BED_COUNT)} बिस्तर`}
              />
            </p>
            <div className="mt-7">
              <Headline />
            </div>
            <p className="type-lead mt-6 max-w-[30em] text-on-frame-2">
              <T
                en="A passerby shares where someone sleeps. Basera sends the nearest van to the nearest free bed, and counts them sheltered only when the caretaker taps Bed given."
                hi="कोई राहगीर बताता है कि कोई कहाँ सो रहा है। बसेरा सबसे पास की वैन को सबसे पास के खाली बिस्तर तक भेजता है, और आश्रय में तभी गिनता है जब देखभालकर्ता बिस्तर दिया दबाए।"
              />
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/report" className={buttonClass("frame-primary", "lg")}>
                <T fixed en="Share where someone sleeps" hi="बताइए कोई कहाँ सो रहा है" />
                <Arrow />
              </Link>
              <Link href="/night" className={buttonClass("frame-secondary", "lg")}>
                <T fixed en="Watch a night replay" hi="एक रात का रीप्ले देखें" />
              </Link>
            </div>
            <p className="type-label mt-4 font-[400] text-on-frame-2">
              <T
                en="No sign up · No photos · Gone in 48 hours"
                hi="साइन अप नहीं · कोई फ़ोटो नहीं · 48 घंटे में मिट जाती है"
              />
            </p>
            <div className="mt-10 w-full max-w-[480px] border-t border-frame-line pt-5">
              <RoleLinks />
            </div>
          </div>
          <ReplayCard />
        </div>
        <p className="type-caption absolute bottom-5 left-6 text-on-frame-2">
          <T
            en="Each light is a night shelter site in Delhi"
            hi="हर रोशनी दिल्ली में एक रैन बसेरे की जगह है"
          />
        </p>
      </section>
    </div>
  );
}
