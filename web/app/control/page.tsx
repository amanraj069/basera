"use client";

import Link from "next/link";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import useSWR from "swr";
import { motion, useReducedMotion } from "motion/react";
import { istTime } from "@/lib/api";
import { getAuthed, postAuthed } from "@/lib/session";
import {
  displayOf,
  escalationWords,
  stopLabel,
  wordsOf,
  type Display,
  type OfficerNight,
  type Stop,
  type Outcome,
} from "@/lib/night";
import { TopBar } from "@/components/TopBar";
import { RoleGate } from "@/components/RoleGate";
import { ColdCheckLine } from "@/components/ColdCheckLine";
import { MapPanel } from "@/components/MapPanel";
import { StepTrail } from "@/components/StepTrail";
import { Countdown } from "@/components/Countdown";
import { PrimaryButton, SecondaryButton, Spinner, buttonClass } from "@/components/Buttons";
import { DataTag } from "@/components/DataTag";
import { DemoBanner } from "@/components/DemoBanner";
import { StateGlyph, StateIcon, StateLabel } from "@/components/StateGlyph";
import { ErrorState, Skeleton, StaleNote } from "@/components/States";
import { Toast } from "@/components/Toast";
import { Arrow } from "@/components/Arrow";
import { Snowflake } from "@/components/Snowflake";
import { Icon, IconTile } from "@/components/icons/Icon";
import { T, W } from "@/components/T";
import { Vignette } from "@/components/home/Vignettes";
import { StopRegister } from "@/components/control/StopRegister";
import { ReportList } from "@/components/control/ReportList";
import { Switcher } from "@/components/Switcher";
import { NightTally } from "@/components/control/NightTally";
import { WatchScene } from "@/components/control/WatchScene";
import { useLang, type Words } from "@/lib/lang";
import { stepWordsBoth } from "@/lib/replay";

// Stops share one tag: SIMULATED on a simulated night, LIVE otherwise.
const stopsTag = (d: OfficerNight) => d.stops[0]?.tag ?? (d.run?.demo ? "SIMULATED" : "LIVE");

// A raised panel on the sunken desk: hairline ring, top highlight, soft shadow.
const PANEL =
  "rounded-panel bg-surface shadow-[var(--highlight),0_0_0_1px_var(--line),var(--sh-xs),0_4px_12px_-6px_rgba(16,42,68,0.08)]";
const GRID =
  "mx-auto grid w-full max-w-[1440px] gap-3 p-3 max-lg:grid-cols-1 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_372px] lg:grid-rows-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_400px]";
const LEFT = "flex min-h-0 min-w-0 flex-col gap-3";
// The map component asks for 320px. Here the panel sets the height.
const MAP = `${PANEL} overflow-hidden max-lg:order-last max-lg:h-[300px] lg:min-h-0 lg:flex-[1.1] [&>div]:min-h-0`;
const REGISTER = `${PANEL} flex min-h-0 flex-col overflow-hidden max-lg:max-h-[420px] lg:flex-1`;
const SIDE = `${PANEL} flex min-h-0 flex-col overflow-hidden max-lg:order-first`;
const TILE =
  "shrink-0 overflow-hidden rounded-tile bg-brand-tint shadow-[var(--highlight),0_0_0_1px_var(--line)]";
const WELL = "divide-y divide-line rounded-tile border border-line bg-surface-sunken";
const BODY = "flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-4";
const FOOT = "flex flex-col gap-3 border-t border-line bg-panel p-4";
const FILL = "flex min-h-0 flex-1 flex-col";
const SELECT =
  "type-body-sm h-9 rounded-control border border-line bg-surface px-2.5 text-text shadow-[var(--highlight),var(--sh-xs)] transition-colors duration-150 hover:border-line-strong";

const SEVERITY: Record<"mild" | "cold" | "severe", Words> = {
  mild: { en: "Mild", hi: "हल्की" },
  cold: { en: "Cold", hi: "ठंडी" },
  severe: { en: "Severe cold", hi: "बहुत ठंडी" },
};

const TINT: Record<Display, string> = {
  sheltered: "bg-sheltered-tint",
  waiting: "bg-waiting-tint",
  revisit: "bg-waiting-tint",
  escalated: "bg-escalated-tint",
  medical: "bg-escalated-tint",
  refused: "bg-refused-tint",
  not_started: "bg-surface-sunken",
};
const DISPLAYS: Display[] = [
  "escalated",
  "medical",
  "waiting",
  "revisit",
  "refused",
  "sheltered",
  "not_started",
];

type Scene = "watch" | "plan" | "tally";

export default function ControlPage() {
  return <RoleGate role="officer">{() => <Control />}</RoleGate>;
}

function Control() {
  const { data, error, mutate } = useSWR<OfficerNight>("/night", getAuthed, {
    refreshInterval: 5000,
  });
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<"stops" | "reports">("stops");
  // The report the officer is looking at, shown on the map.
  const [focus, setFocus] = useState<string | null>(null);
  const lang = useLang();
  const [toast, setToast] = useState<Words | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const select = useCallback((k: string) => setSelected(k), []);
  const back = useCallback(() => setSelected(null), []);

  if (error && !data) {
    return (
      <Shell>
        <div className="mx-auto w-full max-w-[520px] px-4 pt-16">
          <ErrorState
            action={
              <SecondaryButton type="button" size="sm" onClick={() => void mutate()}>
                <T en="Try now" hi="अभी कोशिश करें" />
              </SecondaryButton>
            }
          >
            <T
              en="Tonight's run did not load. Basera tries again every 5 seconds."
              hi="आज रात का रन लोड नहीं हुआ। बसेरा हर 5 सेकंड में फिर कोशिश करता है।"
            />
          </ErrorState>
        </div>
      </Shell>
    );
  }
  if (!data) {
    return (
      <Shell>
        <div className={GRID} data-testid="loading">
          <div className={LEFT}>
            <div className={MAP}>
              <Skeleton className="h-full rounded-none" />
            </div>
            <div className={REGISTER}>
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-8 w-24" />
              </div>
              <div className="flex flex-col gap-2 p-4">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-9 w-full" />
                ))}
              </div>
            </div>
          </div>
          <div className={SIDE}>
            <div className="flex items-center gap-4 border-b border-line p-4">
              <Skeleton className="h-[72px] w-[128px] shrink-0 rounded-tile" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-6 w-full max-w-40" />
              </div>
            </div>
            <div className="flex flex-1 flex-col gap-3 p-4">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
            <div className={FOOT}>
              <Skeleton className="h-11 w-full" />
            </div>
          </div>
        </div>
      </Shell>
    );
  }

  const run = data.run;
  const stopsHead = (
    <>
      <h2 className="type-heading truncate">
        <T en="Tonight's stops" hi="आज रात के स्टॉप" />
      </h2>
      {data.stops.length > 0 && (
        <DataTag
          tag={stopsTag(data)}
          align="end"
          source="People per stop, counted from tonight's reports"
        />
      )}
    </>
  );
  // Once the plan exists the officer can still flip back to the reports.
  const tabs = (
    <Switcher
      size="sm"
      slide="control-lists"
      label={lang === "hi" ? "स्टॉप या सूचनाएँ" : "Stops or reports"}
      value={tab}
      onChange={setTab}
      options={[
        { value: "stops", label: <T en="Stops" hi="स्टॉप" /> },
        { value: "reports", label: <T en="Reports" hi="सूचनाएँ" /> },
      ]}
    />
  );
  return (
    <Shell
      night={data.night}
      centre={<ColdCheckLine check={data.coldCheck} compact />}
      demo={run?.demo === true}
    >
      <h1 className="sr-only">
        <T en="Control room" hi="कंट्रोल रूम" />
      </h1>
      {/* The top bar hides the cold check on small screens, so it sits here. */}
      <div className="px-3 pt-3 lg:hidden">
        <ColdCheckLine check={data.coldCheck} />
      </div>
      <div className={GRID}>
        <div className={LEFT}>
          <section aria-label="Map" className={MAP}>
            <MapPanel
              shelters={data.shelters}
              stops={data.stops}
              selected={selected}
              onSelect={select}
              reports={data.reports}
              focus={focus}
              onFocus={setFocus}
              vans={data.vans}
            />
          </section>
          <aside className={REGISTER} aria-label="Tonight's stops">
            {data.stops.length > 0 && tab === "reports" ? (
              <ReportList reports={data.reports} head={tabs} focus={focus} onFocus={setFocus} />
            ) : data.stops.length === 0 && data.reports.length > 0 ? (
              // Before the plan exists the officer reads what came in.
              <ReportList reports={data.reports} focus={focus} onFocus={setFocus} />
            ) : data.stops.length === 0 ? (
              <>
                <div className="flex items-center border-b border-line px-4 py-3">
                  <h2 className="type-heading truncate">
                    <T en="Tonight's reports" hi="आज रात की सूचनाएँ" />
                  </h2>
                </div>
                <div className="flex items-center gap-4 p-4 max-sm:flex-col max-sm:items-stretch">
                  <div
                    className={`h-[84px] w-[148px] max-sm:aspect-[16/9] max-sm:h-auto max-sm:w-full ${TILE}`}
                  >
                    <Vignette id="report" />
                  </div>
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="type-heading">
                      <T en="No reports yet tonight" hi="आज रात अभी कोई सूचना नहीं" />
                    </p>
                    <p className="type-body-sm max-w-[34em] text-text-2">
                      <T
                        en="When someone shares a location on the public page, it shows here with its area and count. The night run turns the reports into stops."
                        hi="जब कोई सार्वजनिक पेज पर जगह बताता है, तो वह अपने इलाक़े और गिनती के साथ यहाँ दिखती है। रात का रन सूचनाओं को स्टॉप में बदलता है।"
                      />
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <StopRegister
                stops={data.stops}
                selected={selected}
                onSelect={select}
                head={data.reports.length > 0 ? tabs : stopsHead}
              />
            )}
          </aside>
        </div>
        <aside className={SIDE} aria-label="Selected">
          <RightPanel
            data={data}
            selected={selected}
            onSelect={select}
            onBack={back}
            onDone={(m) => {
              setToast(m);
              return mutate();
            }}
          />
        </aside>
      </div>
      <Toast message={toast ? <W w={toast} /> : null} state="sheltered" onDone={clearToast} />
      <StaleNote show={Boolean(error && data)} />
    </Shell>
  );
}

// The page is one screen tall on a desk. On a phone it scrolls as usual.
function Shell({
  children,
  night,
  centre,
  demo = false,
}: {
  children: ReactNode;
  night?: string;
  centre?: ReactNode;
  demo?: boolean;
}) {
  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      {demo && <DemoBanner />}
      <TopBar night={night} role={<T fixed en="Officer" hi="अफ़सर" />} centre={centre} wide />
      <main data-wide className="lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
        {children}
      </main>
    </div>
  );
}

// A small scene beside a two line title, like the steps on the home page.
function PanelHead({
  scene,
  eyebrow,
  title,
  tag,
}: {
  scene: Scene;
  eyebrow: ReactNode;
  title: ReactNode;
  tag?: ReactNode;
}) {
  return (
    <header className="flex items-center gap-4 border-b border-line p-4">
      <div className={`h-[72px] w-[128px] ${TILE}`}>
        {scene === "watch" ? <WatchScene /> : <Vignette id={scene} />}
      </div>
      <div className="min-w-0">
        <p className="type-label text-text-3">{eyebrow}</p>
        <h2 className="type-title mt-1 text-balance">
          {title}
          {tag}
        </h2>
      </div>
    </header>
  );
}

// What went wrong with the last action, above the button it belongs to.
function ActionError({ err }: { err: Words | null }) {
  if (!err) return null;
  return (
    <p role="alert" className="type-body-sm rounded-tile bg-escalated-tint px-3 py-2 text-text">
      <W w={err} />
    </p>
  );
}

// Why a stop was sent up. Selecting it rings the stop on the map.
function EscalationRow({ stop, onSelect }: { stop: Stop; onSelect?: (key: string) => void }) {
  const why = stop.escalatedBecause ? escalationWords(stop.escalatedBecause) : wordsOf("escalated");
  const inner = (
    <>
      <StateIcon state="escalated" size={20} />
      <span className="flex min-w-0 flex-col">
        <span className="type-body-sm font-[500]">
          <T en="Stop" hi="स्टॉप" /> <span className="font-mono">{stopLabel(stop)}</span>
        </span>
        <span className="type-caption text-text-2">
          <W w={why} />
        </span>
      </span>
    </>
  );
  const cls = "flex w-full items-center gap-3 rounded-tile bg-escalated-tint px-3 py-2.5 text-left";
  return onSelect ? (
    <button
      type="button"
      className={`${cls} transition-shadow duration-150 hover:shadow-[0_0_0_1px_var(--line-strong)]`}
      onClick={() => onSelect(stopLabel(stop))}
    >
      {inner}
    </button>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

function RightPanel({
  data,
  selected,
  onSelect,
  onBack,
  onDone,
}: {
  data: OfficerNight;
  selected: string | null;
  onSelect: (key: string) => void;
  onBack: () => void;
  onDone: (msg: Words) => Promise<unknown>;
}) {
  const run = data.run;
  const lang = useLang();
  const reduced = useReducedMotion();
  const [busy, setBusy] = useState(false);
  // An error belongs to the phase it happened in, so it is kept with that
  // phase and never shows above the next one.
  const planState = data.run?.planState ?? null;
  const [failed, setFailed] = useState<{ words: Words; phase: string | null } | null>(null);
  const err = failed && failed.phase === planState ? failed.words : null;
  const stops = data.stops;
  const pickedStop = useMemo(() => stops.find((s) => stopLabel(s) === selected), [stops, selected]);
  const revisitOf = (s: Stop) =>
    stops.find((x) => x.revisit && x.van === s.van && x.stop === s.stop);

  async function act(fn: () => Promise<unknown>, msg: Words) {
    setBusy(true);
    setFailed(null);
    try {
      await fn();
      // Stay busy until the screen shows the new phase, so the same
      // button cannot be pressed twice while the old phase is still drawn.
      await onDone(msg).catch(() => undefined);
    } catch {
      setFailed({
        phase: planState,
        words: {
          en: "That did not go through. The wait may have ended. The screen updates in 5 seconds.",
          hi: "यह नहीं हुआ। इंतज़ार शायद खत्म हो गया। स्क्रीन 5 सेकंड में अपडेट होगी।",
        },
      });
    } finally {
      setBusy(false);
    }
  }

  // The content eases in when the night moves on, never on a plain refresh.
  const phase = (key: string, children: ReactNode) => (
    <motion.div
      key={key}
      className={FILL}
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );

  if (!run || run.planState === "closed") {
    const closed = Boolean(run);
    return phase(
      closed ? "closed" : "idle",
      <StartRun
        busy={busy}
        err={err}
        closed={closed}
        cancelled={Boolean(run?.cancelledAt)}
        outcome={run?.outcome}
        onStart={(body) =>
          act(() => postAuthed("/night/start", body), {
            en: "Night run started.",
            hi: "रात का रन शुरू हुआ।",
          })
        }
      >
        {run?.outcome && <NightTally outcome={run.outcome} tag={run.outcomeTag ?? "LIVE"} />}
        {run?.outcome && run.runId && (
          <Link
            href={`/night?date=${data.night}&run=${encodeURIComponent(run.runId)}`}
            className={`${buttonClass("secondary", "sm")} self-start max-lg:h-11!`}
          >
            <T en="Morning view and replay" hi="सुबह का नतीजा और रीप्ले" />
            <Arrow />
          </Link>
        )}
      </StartRun>,
    );
  }
  if (run.planState === "planning") {
    return phase(
      "planning",
      <div className={FILL} data-testid="planning">
        <PanelHead
          scene="plan"
          eyebrow={<T en="Working on it" hi="काम चल रहा है" />}
          title={<T en="Building tonight's plan" hi="आज रात की योजना बन रही है" />}
        />
        <div className={BODY}>
          <p className="type-body-sm flex items-start gap-2.5 text-text-2">
            <span className="mt-[3px] shrink-0 text-brand">
              <Spinner />
            </span>
            <span>
              <T
                en="Grouping reports and asking for drive times. This takes a few seconds."
                hi="सूचनाओं को जोड़ा जा रहा है और गाड़ी का समय पूछा जा रहा है। इसमें कुछ सेकंड लगते हैं।"
              />
            </span>
          </p>
          <Skeleton className="h-[62px] w-full shrink-0 rounded-tile" />
          <div className="flex flex-col gap-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        </div>
        <footer className={FOOT}>
          <ActionError err={err} />
          <SecondaryButton
            type="button"
            className="w-full"
            disabled={busy}
            data-testid="cancel-run"
            onClick={() =>
              act(() => postAuthed("/night/cancel", {}), {
                en: "Run cancelled. The reports are still here.",
                hi: "रन रद्द हुआ। सूचनाएँ यहीं हैं।",
              })
            }
          >
            {busy && <Spinner />}
            <T en="Cancel this run" hi="यह रन रद्द करें" />
          </SecondaryButton>
          <p className="type-caption text-center text-text-2">
            <T
              en="Stops the plan being built. No van has been sent yet."
              hi="बन रही योजना रुक जाती है। अभी कोई वैन नहीं भेजी गई है।"
            />
          </p>
        </footer>
      </div>,
    );
  }
  if (run.planState === "awaiting_approval") {
    const people = stops.reduce((n, s) => n + s.people, 0);
    const shelters = new Set(stops.map((s) => s.shelter?.code).filter(Boolean)).size;
    return phase(
      "approval",
      <section className={FILL} data-testid="plan-card">
        <PanelHead
          scene="plan"
          eyebrow={<T en="Waiting for you" hi="आपकी मंज़ूरी का इंतज़ार" />}
          title={<T en="Tonight's plan" hi="आज रात की योजना" />}
          tag={
            <DataTag
              tag={stopsTag(data)}
              align="end"
              source="Built by Basera from tonight's reports and free beds"
            />
          }
        />
        <div className={BODY}>
          <dl className="grid shrink-0 grid-cols-4 divide-x divide-line overflow-hidden rounded-tile border border-line bg-surface-sunken">
            {(
              [
                [{ en: "Vans", hi: "वैन" }, data.vans.length],
                [{ en: "Stops", hi: "स्टॉप" }, stops.length],
                [{ en: "Shelters", hi: "आश्रय" }, shelters],
                [{ en: "People", hi: "लोग" }, people],
              ] as const
            ).map(([k, v]) => (
              <div key={k.en} className="flex flex-col-reverse gap-0.5 px-3.5 py-3">
                <dt className="type-caption text-text-2">
                  <W w={k} />
                </dt>
                <dd className="type-title tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          {run.planSeverity && (
            <p className="type-label inline-flex items-center gap-1.5 self-start rounded-full bg-brand-tint px-2.5 py-1 text-brand">
              <Snowflake size={14} />
              <T
                en={`Cold level used: ${SEVERITY[run.planSeverity].en}`}
                hi={`मानी गई ठंड: ${SEVERITY[run.planSeverity].hi}`}
              />
              {run.planSeverityTag && <DataTag tag={run.planSeverityTag} />}
            </p>
          )}
          <div className="flex flex-col">
            <p className="type-label sticky top-0 z-10 -mt-4 flex items-center justify-between bg-surface px-2 pt-4 pb-2 text-text-2">
              <T en="Stop and shelter" hi="स्टॉप और आश्रय" />
              <span className="flex items-center gap-2">
                <T en="Drive" hi="गाड़ी" />
                <DataTag
                  tag="ESTIMATE"
                  align="end"
                  source="Drive times by car from Amazon Location, worked out when the plan was built"
                />
              </span>
            </p>
            <ul className="flex flex-col gap-2">
              {stops.map((s) => {
                const key = stopLabel(s);
                return (
                  <li key={key}>
                    <button
                      type="button"
                      aria-pressed={selected === key}
                      onClick={() => onSelect(key)}
                      className={`flex min-h-14 w-full items-center gap-3 rounded-tile border border-line px-3 py-2.5 text-left transition-colors duration-150 ${selected === key ? "bg-surface-sunken" : "hover:bg-panel"}`}
                    >
                      <span className="type-mono shrink-0 rounded-tag bg-surface-sunken px-1.5 py-0.5 shadow-[0_0_0_1px_var(--line)]">
                        {key}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span
                          className={`type-body-sm truncate ${s.shelter ? "" : "text-waiting"}`}
                        >
                          {s.shelter?.name ?? (
                            <T en="No shelter with beds" hi="बिस्तर वाला कोई आश्रय नहीं" />
                          )}
                        </span>
                        <span className="type-caption text-text-2">
                          <T
                            en={`${s.people} ${s.people === 1 ? "person" : "people"}`}
                            hi={`${s.people} ${s.people === 1 ? "व्यक्ति" : "लोग"}`}
                          />
                        </span>
                      </span>
                      {s.shelter && (
                        <span className="type-mono shrink-0 text-text-2">
                          {s.shelter.driveMinutes} <T en="min" hi="मिनट" />
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="mt-auto flex shrink-0 flex-col gap-2.5 rounded-tile border border-line bg-surface-sunken px-4 py-3.5">
            <h3 className="type-label text-text-2">
              <T en="After you approve" hi="मंज़ूरी के बाद" />
            </h3>
            <ol className="flex flex-col gap-2">
              {(
                [
                  {
                    en: "Each crew gets its briefing and the exact spots.",
                    hi: "हर दल को उसकी ब्रीफ़िंग और सही जगहें मिलती हैं।",
                  },
                  {
                    en: "A bed is counted only when the caretaker confirms.",
                    hi: "बिस्तर तभी गिना जाता है जब देखरेख करने वाला पुष्टि करे।",
                  },
                  {
                    en: "A stop with no answer is rerouted, then escalated.",
                    hi: "जवाब न मिले तो स्टॉप का रास्ता बदलता है, फिर ऊपर भेजा जाता है।",
                  },
                ] as const
              ).map((w, i) => (
                <li key={w.en} className="type-body-sm flex items-start gap-2.5 text-text-2">
                  <span className="type-mono mt-px grid size-5 shrink-0 place-items-center rounded-full bg-surface text-[11px] shadow-[0_0_0_1px_var(--line)]">
                    {i + 1}
                  </span>
                  <W w={w} />
                </li>
              ))}
            </ol>
          </div>
        </div>
        <footer className={FOOT}>
          {run.awaitDeadline && (
            <span className="self-start rounded-full bg-waiting-tint px-3 py-1">
              <Countdown
                deadline={run.awaitDeadline}
                label={{ en: "Escalates in", hi: "ऊपर भेजने में" }}
              />
            </span>
          )}
          <ActionError err={err} />
          <PrimaryButton
            type="button"
            className="w-full"
            data-testid="approve-plan"
            disabled={busy || !run.awaitKey}
            onClick={() =>
              act(() => postAuthed("/decisions", { key: run.awaitKey, outcome: "approved" }), {
                en: "Plan approved.",
                hi: "योजना मंज़ूर हुई।",
              })
            }
          >
            {busy && <Spinner />}
            <T en="Approve plan" hi="योजना मंज़ूर करें" />
          </PrimaryButton>
          <SecondaryButton
            type="button"
            className="w-full"
            disabled={busy}
            data-testid="turn-down-plan"
            onClick={() =>
              act(() => postAuthed("/night/cancel", {}), {
                en: "Plan turned down. The reports are free for a new plan.",
                hi: "योजना ठुकराई गई। सूचनाएँ नई योजना के लिए खाली हैं।",
              })
            }
          >
            <T en="Turn down and cancel the run" hi="ठुकराएँ और रन रद्द करें" />
          </SecondaryButton>
        </footer>
      </section>,
    );
  }

  if (!pickedStop) {
    const urgent = stops.filter((s) => displayOf(s.state) === "escalated");
    const counts = DISPLAYS.map((d) => ({
      d,
      n: stops.filter((s) => displayOf(s.state) === d).length,
    })).filter((c) => c.n > 0);
    return phase(
      "overview",
      <div className={FILL}>
        <PanelHead
          scene="watch"
          eyebrow={<T en="Plan approved" hi="योजना मंज़ूर" />}
          title={<T en="Night in progress" hi="रात का काम जारी है" />}
        />
        <div className={BODY}>
          <section className="flex flex-col gap-2">
            <h3 className="type-label text-text-2">
              <T en="Needs you" hi="आपकी ज़रूरत है" />
            </h3>
            {urgent.length === 0 ? (
              <p className="type-body-sm flex items-center gap-2.5">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-tint text-brand shadow-[var(--highlight),0_0_0_1px_var(--line)]">
                  <Snowflake size={18} />
                </span>
                <T en="Nothing needs you right now." hi="अभी किसी चीज़ को आपकी ज़रूरत नहीं।" />
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {urgent.map((s) => (
                  <li key={stopLabel(s)}>
                    <EscalationRow stop={s} onSelect={onSelect} />
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="flex flex-col gap-2">
            <h3 className="type-label flex items-center gap-2 text-text-2">
              <T en="Stops so far" hi="अब तक के स्टॉप" />
              <DataTag
                tag={stopsTag(data)}
                source="People per stop, counted from tonight's reports"
              />
            </h3>
            <ul className="flex flex-wrap gap-2">
              {counts.map(({ d, n }) => (
                <li
                  key={d}
                  className="type-label inline-flex items-center gap-1.5 rounded-full border border-line bg-panel px-2.5 py-1"
                >
                  <StateGlyph state={d} />
                  <W w={wordsOf(d)} />
                  <span className="font-mono tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
          </section>
          {data.vans.length > 0 && (
            <section className="flex flex-col gap-1">
              <h3 className="type-label text-text-2">
                <T en="Vans" hi="वैन" />
              </h3>
              <ul className="flex flex-col">
                {data.vans.map((v) => (
                  <li
                    key={v.van}
                    className="flex items-center gap-3 border-b border-line py-2 last:border-b-0"
                  >
                    <IconTile name="van" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="type-body-sm flex items-baseline gap-2">
                        <span className="font-[500]">
                          <T en={`Van ${v.van}`} hi={`वैन ${v.van}`} />
                        </span>
                        <span className="text-text-2">
                          <T
                            en={`${v.stops} ${v.stops === 1 ? "stop" : "stops"}`}
                            hi={`${v.stops} स्टॉप`}
                          />
                        </span>
                        <DataTag tag={v.tag} />
                      </span>
                      {v.awaitKind === "accept" && v.awaitDeadline && (
                        <span className="flex flex-wrap items-baseline gap-x-3">
                          <span className="type-caption text-text-2">
                            <T en="Waiting for the crew to accept" hi="क्रू के स्वीकार करने का इंतज़ार" />
                          </span>
                          <Countdown
                            deadline={v.awaitDeadline}
                            label={{ en: "Time left", hi: "बचा समय" }}
                          />
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p className="type-body-sm text-text-2">
            <T
              en="Pick a stop in the list or on the map to see its steps."
              hi="कदम देखने के लिए सूची या नक्शे से कोई स्टॉप चुनें।"
            />
          </p>
        </div>
      </div>,
    );
  }

  const d = displayOf(pickedStop.state);
  const revisit = revisitOf(pickedStop);
  const one = pickedStop.people === 1;
  const spot = `${pickedStop.lat.toFixed(2)}, ${pickedStop.lng.toFixed(2)}`;
  const zone = pickedStop.zone ? `, ${pickedStop.zone}` : "";
  return phase(
    `stop-${stopLabel(pickedStop)}`,
    <section className={FILL} data-testid="stop-detail">
      <header className="flex items-center gap-3 border-b border-line p-4">
        <button
          type="button"
          onClick={onBack}
          aria-label={lang === "hi" ? "रात पर वापस" : "Back to the night"}
          className={`${buttonClass("ghost", "sm")} -ml-2 max-lg:size-11!`}
        >
          <Icon name="chevron-left" size={16} />
        </button>
        <h2 className="type-title">
          <T en="Stop" hi="स्टॉप" /> {stopLabel(pickedStop)}
        </h2>
        <span className={`ml-auto rounded-full px-2.5 py-1 ${TINT[d]}`}>
          <StateLabel state={d} />
        </span>
      </header>
      <div
        className={`${BODY} focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand`}
        tabIndex={0}
        role="group"
        aria-label={lang === "hi" ? "स्टॉप का ब्योरा" : "Stop details"}
      >
        {d === "escalated" && <EscalationRow stop={pickedStop} />}
        <ul className={`shrink-0 ${WELL}`}>
          <li className="type-body-sm flex items-start gap-3 px-3 py-2.5">
            <Icon name="people" size={16} className="mt-[3px] shrink-0 text-text-2" />
            <span>
              <DataTag tag={pickedStop.tag} source="Counted from tonight's reports" />{" "}
              <span className="font-mono">{pickedStop.people}</span>{" "}
              <T
                en={`${one ? "person" : "people"} near ${spot}${zone}`}
                hi={`${one ? "व्यक्ति" : "लोग"}, ${spot} के पास${zone}`}
              />
            </span>
          </li>
          <li className="type-body-sm flex items-start gap-3 px-3 py-2.5">
            <Icon name="shelter" size={16} className="mt-[3px] shrink-0 text-text-2" />
            <span className="min-w-0 flex-1">
              <T en="Going to" hi="जा रहे हैं:" />{" "}
              {pickedStop.shelter?.name ?? <T en="no shelter" hi="कोई आश्रय नहीं" />}
            </span>
            {pickedStop.shelter && (
              <span className="shrink-0 font-mono text-text-2">
                {pickedStop.shelter.driveMinutes} <T en="min" hi="मिनट" />{" "}
                <DataTag tag="ESTIMATE" source="Drive time by car from Amazon Location" />
              </span>
            )}
          </li>
          <li className="type-body-sm flex items-start gap-3 px-3 py-2.5">
            <Icon name="van" size={16} className="mt-[3px] shrink-0 text-text-2" />
            <span>
              <T en={`Van ${pickedStop.van}`} hi={`वैन ${pickedStop.van}`} />
            </span>
          </li>
        </ul>
        <section className="flex flex-col gap-3">
          <h3 className="type-label text-text-2">
            <T en="Steps" hi="कदम" />
          </h3>
          <StepTrail stop={pickedStop} revisit={revisit} vertical />
        </section>
        <section className="flex flex-col gap-1">
          <h3 className="type-label text-text-2">
            <T en="History" hi="इतिहास" />
          </h3>
          <ol className="flex flex-col">
            {[
              ...(pickedStop.history ?? []),
              ...(revisit?.history ?? []).map((h) => ({ ...h, revisit: true })),
            ].map((h, i) => {
              const w = stepWordsBoth({
                step: h.step,
                reason: h.refusalReason ?? null,
                revisit: "revisit" in h,
              });
              return (
                <li
                  key={i}
                  className="type-body-sm flex gap-3 border-b border-line py-2 last:border-b-0"
                >
                  <span className="w-12 shrink-0 font-mono text-text-2">{istTime(h.at)}</span>
                  <span>
                    {"revisit" in h && <T en="Revisit: " hi="दोबारा: " />}
                    <W w={w} />
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </section>,
  );
}

// A real checkbox drawn as a switch. The label around it is the target.
function Switch({ checked, onChange }: { checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="relative order-last h-6 w-10 shrink-0 rounded-full bg-line-strong transition-colors duration-150 peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-surface after:shadow-xs after:transition-transform after:duration-150 peer-checked:after:translate-x-4"
      />
    </>
  );
}

const FIELD =
  "type-body-sm relative flex min-h-12 cursor-pointer items-center justify-between gap-3 px-3 py-2";

function StartRun({
  busy,
  err,
  closed,
  cancelled = false,
  outcome,
  onStart,
  children,
}: {
  outcome?: Outcome;
  busy: boolean;
  err: Words | null;
  closed: boolean;
  cancelled?: boolean;
  onStart: (b: object) => void;
  children?: ReactNode;
}) {
  const lang = useLang();
  const hi = lang === "hi";
  const [demo, setDemo] = useState(true);
  const [severity, setSeverity] = useState<"" | "mild" | "cold" | "severe">("");
  const [vans, setVans] = useState(2);
  const [plant, setPlant] = useState(false);
  // A closed run shows its outcome first. "New run" brings back the same
  // start form as before the night, with the last run kept below it.
  const [fresh, setFresh] = useState(!closed);
  // The previous run is one short row until it is opened.
  const [open, setOpen] = useState(false);
  const total = outcome
    ? outcome.sheltered + outcome.refused + outcome.medical + outcome.escalated
    : 0;
  return (
    <section className={FILL} data-testid="start-run">
      {fresh ? (
        <PanelHead
          scene="watch"
          eyebrow={<T en="Before the night" hi="रात से पहले" />}
          title={<T en="Start tonight's run" hi="आज रात का रन शुरू करें" />}
        />
      ) : (
        <PanelHead
          scene="tally"
          eyebrow={
            cancelled ? (
              <T en="Nothing was sent" hi="कुछ नहीं भेजा गया" />
            ) : (
              <T en="Night closed" hi="रात पूरी हुई" />
            )
          }
          title={
            cancelled ? (
              <T en="Run cancelled" hi="रन रद्द हुआ" />
            ) : (
              <T en="This run is closed" hi="यह रन पूरा हुआ" />
            )
          }
        />
      )}
      <div className={BODY}>
        {!fresh && children}
        {!fresh && cancelled && (
          <p className="type-body-sm shrink-0 rounded-tile border border-line bg-surface-sunken px-4 py-3 text-text-2">
            <T
              en="No van left and nobody was counted. Tonight's reports are waiting for the next plan."
              hi="कोई वैन नहीं निकली और किसी की गिनती नहीं हुई। आज रात की सूचनाएँ अगली योजना का इंतज़ार कर रही हैं।"
            />
          </p>
        )}
        {fresh && (
          <p className="type-body-sm text-text-2">
            <T en="Builds a plan from tonight's reports." hi="आज रात की सूचनाओं से योजना बनाता है।" />
          </p>
        )}
        <div className={`shrink-0 ${WELL} ${fresh ? "" : "hidden"}`}>
          <label className={FIELD}>
            <Switch checked={demo} onChange={setDemo} />
            <span>
              <T en="Simulated night, waits shortened to seconds" hi="सिम्युलेटेड रात, इंतज़ार सेकंडों में" />
            </span>
          </label>
          {demo && (
            <label className={`${FIELD} row-in`}>
              <span>
                <T en="Severity for this simulated night" hi="इस सिम्युलेटेड रात के लिए ठंड" />
              </span>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as typeof severity)}
                className={`${SELECT} w-[176px] shrink-0`}
              >
                <option value="">{hi ? "आज रात की ठंड की जाँच" : "Tonight's cold check"}</option>
                <option value="mild">{hi ? "हल्की, SIMULATED" : "Mild, SIMULATED"}</option>
                <option value="cold">{hi ? "ठंडी, SIMULATED" : "Cold, SIMULATED"}</option>
                <option value="severe">{hi ? "बहुत ठंडी, SIMULATED" : "Severe, SIMULATED"}</option>
              </select>
            </label>
          )}
          {demo && (
            <label className={`${FIELD} row-in`}>
              <Switch checked={plant} onChange={setPlant} />
              <span>
                <T
                  en="Plant a wrong count in the briefing, to show the check"
                  hi="जाँच दिखाने के लिए ब्रीफ़िंग में गलत संख्या डालें"
                />
              </span>
            </label>
          )}
          <label className={FIELD}>
            <span>
              <T en="Vans out tonight" hi="आज रात कितनी वैन" />
            </span>
            <select
              value={vans}
              onChange={(e) => setVans(Number(e.target.value))}
              className={`${SELECT} w-[72px] shrink-0`}
            >
              <option value={1}>1</option>
              <option value={2}>2</option>
            </select>
          </label>
        </div>
        {fresh && outcome && (
          <div
            className="flex shrink-0 flex-col overflow-hidden rounded-tile border border-line"
            data-testid="previous-run"
          >
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
              className="flex min-h-14 w-full items-center gap-3 bg-surface-sunken px-4 py-2.5 text-left"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="type-label text-text-2">
                  <T en="Previous run" hi="पिछला रन" />
                </span>
                <span className="type-body-sm truncate">
                  <T
                    en={`${total} ${total === 1 ? "person" : "people"}, ${outcome.sheltered} sheltered, ${outcome.escalated} escalated`}
                    hi={`${total} ${total === 1 ? "व्यक्ति" : "लोग"}, ${outcome.sheltered} आश्रय में, ${outcome.escalated} ऊपर भेजे गए`}
                  />
                </span>
              </span>
              <span className="type-label shrink-0 text-brand">
                {open ? <T en="Hide" hi="छिपाएँ" /> : <T en="Expand" hi="खोलें" />}
              </span>
              <span
                aria-hidden
                className={`shrink-0 text-text-2 transition-transform duration-200 ${open ? "rotate-90" : ""}`}
              >
                <Icon name="chevron-right" size={16} />
              </span>
            </button>
            {open && (
              <div className="row-in flex flex-col gap-3 border-t border-line p-3">{children}</div>
            )}
          </div>
        )}
      </div>
      <footer className={`${FOOT} ${fresh ? "hidden" : ""}`}>
        <PrimaryButton
          type="button"
          className="w-full"
          data-testid="new-run"
          onClick={() => setFresh(true)}
        >
          <T en="New run" hi="नया रन" />
        </PrimaryButton>
      </footer>
      <footer className={`${FOOT} ${fresh ? "" : "hidden"}`}>
        <ActionError err={err} />
        <PrimaryButton
          type="button"
          className="w-full"
          data-testid="start-night-run"
          disabled={busy}
          onClick={() =>
            onStart({
              demo,
              vans,
              ...(demo && severity ? { severity } : {}),
              ...(demo && plant ? { plantWrongCount: true } : {}),
            })
          }
        >
          {busy && <Spinner />}
          <T en="Start night run" hi="रात का रन शुरू करें" />
        </PrimaryButton>
        <p className="type-caption text-center text-text-2">
          <T
            en="The night runs from 22:00 to 04:00 whatever the cold check says."
            hi="ठंड की जाँच कुछ भी कहे, रात 10 बजे से सुबह 4 बजे तक काम चलता है।"
          />
        </p>
      </footer>
    </section>
  );
}
