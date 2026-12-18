"use client";

import Link from "next/link";
import { useRef, type PointerEvent } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { BED_COUNT, SHELTER_COUNT } from "@/lib/shelter-map";
import { CONTAINER } from "../Page";
import { Arrow } from "../Arrow";
import { Mark } from "../Mark";
import { buttonClass } from "../Buttons";
import { RoleLinks } from "../Roles";
import { T } from "../T";
import { StarField } from "./Space";
import { ReplayCard } from "./ReplayCard";
import { ShelterMap } from "./ShelterMap";
import { LogoStrip } from "./Services";

const EASE = [0.22, 1, 0.36, 1] as const;

function Headline() {
  const still = useReducedMotion();
  const lines = {
    en: ["Find the free bed", "before the cold finds them."],
    hi: ["खाली बिस्तर ढूँढिए,", "ठंड के पहुँचने से पहले।"],
  };
  return (
    <h1
      id="hero-title"
      className="type-hero mx-auto max-w-[15ch] text-[clamp(44px,6.4vw,84px)] text-on-frame"
    >
      <span className="t-fixed w-full">
        {(["en", "hi"] as const).map((l) => (
          <span key={l} data-l={l} lang={l === "hi" ? "hi" : undefined}>
            {lines[l].map((line, i) => (
              <motion.span
                key={line}
                className="block"
                initial={still ? false : { opacity: 0, y: 18, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.9, delay: 0.1 + i * 0.12, ease: EASE }}
              >
                {line}{" "}
              </motion.span>
            ))}
          </span>
        ))}
      </span>
    </h1>
  );
}

// Rises in once after the headline, for the lead, buttons and roles.
function Rise({
  i,
  children,
  className = "",
}: {
  i: number;
  children: React.ReactNode;
  className?: string;
}) {
  const still = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={still ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.35 + i * 0.08, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

// The night frame. Two star fields at different depths drift as the page
// scrolls and lean toward the pointer, and the words lift away as the
// product rises over them. Still when reduced motion is on.
function NightSky({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const farY = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const nearY = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const glowY = useTransform(scrollYProgress, [0, 1], [0, -80]);
  const wordsY = useTransform(scrollYProgress, [0, 1], [0, -110]);
  const wordsOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 20, mass: 0.8 });
  const sy = useSpring(py, { stiffness: 60, damping: 20, mass: 0.8 });
  const farX = useTransform(sx, (v) => v * 6);
  const nearX = useTransform(sx, (v) => v * 16);
  const farShift = useTransform(sy, (v) => v * 4);
  const nearShift = useTransform(sy, (v) => v * 10);
  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (still || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set(((e.clientX - r.left) / r.width) * 2 - 1);
    py.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const s = (v: object) => (still ? undefined : v);

  return (
    <div className="px-3 pt-3">
      <section
        ref={ref}
        aria-labelledby="hero-title"
        onPointerMove={onMove}
        onPointerLeave={() => {
          px.set(0);
          py.set(0);
        }}
        className="relative isolate mx-auto max-w-[1440px] overflow-hidden rounded-band border border-frame-line bg-frame text-on-frame"
      >
        <motion.div className="absolute inset-0" style={s({ y: farY })}>
          <motion.div className="absolute inset-0" style={s({ x: farX, y: farShift })}>
            <StarField count={110} maxTop={85} seed={1} />
          </motion.div>
        </motion.div>
        <motion.div className="absolute inset-0" style={s({ y: nearY })}>
          <motion.div className="absolute inset-0" style={s({ x: nearX, y: nearShift })}>
            <StarField count={28} maxTop={75} seed={7} />
          </motion.div>
        </motion.div>
        {/* A cold glow low in the frame, where the product rises from. */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[420px]"
          style={s({ y: glowY })}
        >
          <div className="absolute bottom-[-120px] left-1/2 h-[360px] w-[78%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(140,192,224,0.22),transparent)]" />
        </motion.div>
        <motion.div className="relative z-10" style={s({ y: wordsY, opacity: wordsOpacity })}>
          {children}
        </motion.div>
      </section>
    </div>
  );
}

// The product window tips up from an angle and settles flat as it scrolls in.
function TiltIn({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 30%"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [18, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.92, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [48, 0]);
  if (still) return <div ref={ref}>{children}</div>;
  return (
    <div ref={ref} className="[perspective:1800px]">
      <motion.div style={{ rotateX, scale, y, transformOrigin: "50% 0%" }}>{children}</motion.div>
    </div>
  );
}

const fmt = new Intl.NumberFormat("en-IN");

export function Hero() {
  return (
    <>
      <NightSky>
        <div className="mx-auto flex max-w-[1000px] flex-col items-center px-6 pt-20 pb-[280px] text-center max-sm:px-4 max-sm:pt-14 max-sm:pb-[200px]">
          <Rise i={-3}>
            <Link
              href="/#how"
              className="group type-body-sm mb-9 inline-flex items-center gap-2 rounded-full border border-frame-line bg-white/[0.04] py-1 pr-3 pl-1 text-on-frame-2 transition-colors duration-200 hover:border-white/25 hover:text-on-frame"
            >
              <span className="rounded-full bg-[rgba(140,192,224,0.16)] px-2 py-0.5 font-[500] text-[#bfe0f5]">
                22:00 <T en="to" hi="से" /> 04:00
              </span>
              <T en="See how one night runs" hi="देखिए एक रात कैसे चलती है" />
              <Arrow />
            </Link>
          </Rise>
          <Headline />
          <Rise i={0}>
            <p className="type-lead mx-auto mt-7 max-w-[34em] text-on-frame-2">
              <T
                en="A passerby shares where someone sleeps. Basera sends the nearest van to the nearest free bed, and counts them sheltered only when the caretaker confirms."
                hi="कोई राहगीर बताता है कि कोई कहाँ सो रहा है। बसेरा सबसे पास की वैन को सबसे पास के खाली बिस्तर तक भेजता है, और आश्रय में तभी गिनता है जब देखभालकर्ता पुष्टि करे।"
              />
            </p>
          </Rise>
          <Rise i={1} className="mt-9 flex flex-wrap justify-center gap-3">
            <Link
              href="/report"
              className={`${buttonClass("frame-primary", "lg")} hover:shadow-[0_0_0_4px_rgba(191,224,245,0.16),0_10px_30px_-8px_rgba(140,192,224,0.5)]`}
            >
              <T en="Share where someone sleeps" hi="बताइए कोई कहाँ सो रहा है" />
              <Arrow />
            </Link>
            <Link href="/night" className={buttonClass("frame-secondary", "lg")}>
              <T en="Watch a night replay" hi="एक रात का रीप्ले देखें" />
            </Link>
          </Rise>
          <Rise i={2} className="mt-10 flex justify-center">
            <RoleLinks center />
          </Rise>
        </div>
      </NightSky>

      {/* The latest saved night, rising out of the hero. */}
      <div className={`${CONTAINER} relative z-10 -mt-[200px] max-sm:-mt-[140px]`}>
        <TiltIn>
          <div className="card overflow-hidden shadow-[var(--highlight),0_50px_100px_-40px_rgba(4,8,11,0.6)]">
            <div className="flex h-11 items-center gap-2.5 border-b border-line bg-panel px-4">
              <span className="flex gap-1.5" aria-hidden="true">
                <span className="size-2.5 rounded-full bg-line-strong" />
                <span className="size-2.5 rounded-full bg-line-strong" />
                <span className="size-2.5 rounded-full bg-line-strong" />
              </span>
              <span className="ml-3 flex items-center gap-2">
                <Mark size={16} />
                <span className="type-label">basera</span>
                <span aria-hidden="true" className="text-text-3">
                  /
                </span>
                <span className="type-label font-[400] text-text-2">
                  <T en="Night replay" hi="रात का रीप्ले" />
                </span>
              </span>
              <Link
                href="/night"
                className="group type-label ml-auto inline-flex items-center gap-1.5 rounded-control px-2 py-1 text-text-2 transition-colors hover:bg-surface-sunken hover:text-text"
              >
                <T fixed en="Open" hi="खोलें" />
                <Arrow />
              </Link>
            </div>
            <div className="flex flex-wrap">
              <ReplayCard />
              <figure className="m-0 min-w-0 flex-[1_1_320px] border-l border-line p-5 max-[960px]:border-t max-[960px]:border-l-0">
                <figcaption className="type-heading">
                  <T en="Delhi's night shelters" hi="दिल्ली के रैन बसेरे" />
                </figcaption>
                <p className="type-body-sm mt-0.5 mb-3 text-text-2">
                  <T
                    en={`${SHELTER_COUNT} shelters, ${fmt.format(BED_COUNT)} beds, from the public shelter pages`}
                    hi={`${SHELTER_COUNT} आश्रय, ${fmt.format(BED_COUNT)} बिस्तर, सार्वजनिक आश्रय पेजों से`}
                  />
                </p>
                <div className="mx-auto max-w-[340px] px-6">
                  <ShelterMap />
                </div>
              </figure>
            </div>
          </div>
        </TiltIn>
        <div className="mt-16 flex flex-col items-center gap-6">
          <p className="type-body-sm text-text-3">
            <T en="Runs on AWS, in ap-south-1" hi="AWS पर चलता है, ap-south-1 में" />
          </p>
          <LogoStrip />
        </div>
      </div>
    </>
  );
}
