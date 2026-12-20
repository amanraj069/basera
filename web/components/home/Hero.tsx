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
import { CONTAINER } from "../Page";
import { Arrow } from "../Arrow";
import { buttonClass } from "../Buttons";
import { T } from "../T";
import { StarField } from "./Space";
import { Snow } from "./Snow";
import { Icon } from "../icons/Icon";
import { ColdNight } from "./ColdNight";
import { WarmGift } from "./WarmGift";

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
      className="type-hero mx-auto max-w-[15ch] text-[clamp(40px,min(6vw,8.4svh),80px)] text-on-frame"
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
    <div className="snap-start px-3 pt-3">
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
        <Snow />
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

// One way to help: a drawing, a question and the button that answers it.
// The two cards tip up from an angle and settle flat as they scroll in.
// Phones keep them flat.
function TiltIn({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 30%"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [16, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.94, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [16, 0]);
  if (still) return <div ref={ref}>{children}</div>;
  return (
    <div ref={ref} className="[perspective:1800px]">
      <motion.div
        className="max-sm:!transform-none"
        style={{ rotateX, scale, y, transformOrigin: "50% 0%" }}
      >
        {children}
      </motion.div>
    </div>
  );
}

function HelpCard({
  id,
  art,
  title,
  body,
  corner,
  children,
}: {
  id: string;
  art: React.ReactNode;
  title: React.ReactNode;
  body: React.ReactNode;
  // Phones only: a small action in the top right of the drawing.
  corner?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col rounded-window bg-surface p-3 shadow-[var(--highlight),0_32px_64px_-36px_rgba(4,8,11,0.5)] max-sm:p-2"
    >
      {/* The drawing sits in its own soft well, so the card needs no lines. */}
      <div className="relative grid h-[clamp(220px,34svh,300px)] place-items-center overflow-hidden rounded-[calc(var(--radius-window)-10px)] bg-brand-tint px-6 py-4 max-sm:h-[172px] max-sm:px-3 max-sm:py-1">
        {art}
        {corner}
      </div>
      <div className="flex flex-1 flex-col px-6 pt-6 pb-5 max-lg:px-4 max-sm:px-3.5 max-sm:pt-5 max-sm:pb-3.5">
        <h2
          id={id}
          className="type-display max-w-[14em] text-[32px] leading-[38px] max-lg:text-[28px] max-lg:leading-[34px] max-sm:!text-[20px] max-sm:!leading-[25px]"
        >
          {title}
        </h2>
        <p className="type-body mt-2.5 max-w-[32em] text-[15px] leading-[24px] text-text-2 max-sm:mt-2 max-sm:text-[13px] max-sm:leading-[20px]">
          {body}
        </p>
        <div className="mt-auto flex items-center justify-between gap-4 pt-7 max-sm:flex-col max-sm:items-stretch max-sm:gap-1 max-sm:pt-5 max-sm:[&>a]:justify-center">
          {children}
        </div>
      </div>
    </section>
  );
}

export function Hero() {
  return (
    <>
      <NightSky>
        <div className="mx-auto flex min-h-[calc(100svh+44px)] max-w-[1000px] flex-col items-center justify-center px-6 pt-10 pb-[216px] text-center max-sm:min-h-0 max-sm:px-6 max-sm:pt-12 max-sm:pb-[196px]">
          <Headline />
          <Rise i={0}>
            <p className="type-lead mx-auto mt-[clamp(16px,2.6svh,28px)] max-w-[36em] text-on-frame-2 max-sm:mt-5 max-sm:text-[14px] max-sm:leading-[22px]">
              <T
                en="A passerby shares where someone sleeps. Basera sends the nearest van to the nearest free bed, and counts them sheltered only when the crew drops them there."
                hi="कोई राहगीर बताता है कि कोई कहाँ सो रहा है। बसेरा सबसे पास की वैन को सबसे पास के खाली बिस्तर तक भेजता है, और आश्रय में तभी गिनता है जब क्रू उन्हें वहाँ पहुँचा दे।"
              />
            </p>
          </Rise>
          <Rise
            i={1}
            className="mt-[clamp(20px,3.6svh,36px)] flex flex-wrap justify-center gap-3 max-sm:mt-8"
          >
            <Link
              href="/report"
              className={`${buttonClass("frame-primary", "lg")} max-sm:h-11 max-sm:px-5 hover:shadow-[0_0_0_4px_rgba(191,224,245,0.16),0_10px_30px_-8px_rgba(140,192,224,0.5)]`}
            >
              <T en="Found someone homeless?" hi="किसी बेघर को देखा?" />
              <Arrow />
            </Link>
            {/* Phones keep one button here. */}
            <Link
              href="/signin"
              className={`${buttonClass("frame-secondary", "lg")} max-sm:hidden`}
            >
              <T en="Sign in" hi="साइन इन" />
            </Link>
          </Rise>
        </div>
      </NightSky>

      {/* The two ways to help, rising out of the hero. */}
      <div className={`${CONTAINER} relative z-10 -mt-[200px] max-sm:-mt-[150px]`}>
        <TiltIn>
          <div className="grid grid-cols-2 gap-6 max-md:grid-cols-1 max-sm:gap-5">
            <HelpCard
              id="closing-title"
              art={<ColdNight className="block h-full w-auto max-w-full scale-[1.32]" />}
              title={
                <T en="Seen someone sleeping outside tonight?" hi="आज रात किसी को बाहर सोते देखा?" />
              }
              corner={
                <a
                  href="tel:112"
                  className="type-label absolute top-2 right-2 inline-flex h-9 items-center gap-1.5 rounded-full bg-surface pr-3.5 pl-2.5 text-escalated shadow-[var(--sh-xs)] active:scale-[0.96] sm:hidden"
                >
                  <Icon name="phone" size={16} />
                  <T en="Call 112" hi="112 पर कॉल करें" />
                </a>
              }
              body={
                <T
                  en="Share the spot and how many people. If someone looks unwell, call 112 first."
                  hi="जगह और लोगों की गिनती बताइए। अगर कोई बीमार लगे, तो पहले 112 पर कॉल करें।"
                />
              }
            >
              <Link
                href="/report"
                className={`${buttonClass("primary", "lg")} max-sm:h-11 max-sm:px-4`}
              >
                <T fixed en="Found someone homeless?" hi="किसी बेघर को देखा?" />
                <Arrow />
              </Link>
              <a
                href="tel:112"
                className="type-label inline-flex h-11 items-center gap-2 rounded-control bg-escalated-tint px-4 whitespace-nowrap text-escalated transition-transform duration-150 active:scale-[0.97] max-sm:hidden"
              >
                <Icon name="phone" size={16} />
                <T en="Call 112" hi="112 पर कॉल करें" />
              </a>
            </HelpCard>
            <HelpCard
              id="gift-title"
              art={<WarmGift className="block h-full w-auto max-w-full scale-[1.32]" />}
              title={<T en="A spare blanket or jacket at home?" hi="घर में कोई फ़ालतू कंबल या जैकेट है?" />}
              body={
                <T
                  en="Leave it at a collection point. A volunteer carries it to a shelter that asked for it tonight."
                  hi="इसे किसी संग्रह केंद्र पर छोड़ दीजिए। एक स्वयंसेवक इसे उस रैन बसेरे तक पहुँचाता है जिसने आज रात माँगा है।"
                />
              }
            >
              <Link
                href="/blankets/give"
                className={`${buttonClass("primary", "lg")} max-sm:h-11 max-sm:px-4`}
              >
                <T fixed en="Give a blanket" hi="कंबल दीजिए" />
                <Arrow />
              </Link>
              <Link
                href="/blankets"
                className="group type-label inline-flex h-11 items-center gap-1.5 rounded-control whitespace-nowrap text-brand hover:text-brand-hover max-sm:hidden"
              >
                <T fixed en="See what shelters need" hi="देखें रैन बसेरों को क्या चाहिए" />
                <Arrow />
              </Link>
            </HelpCard>
          </div>
        </TiltIn>
      </div>
    </>
  );
}
