"use client";

import Link from "next/link";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import useSWR, { mutate as refresh } from "swr";
import { motion, useReducedMotion } from "motion/react";
import { istTime } from "@/lib/api";
import { getAuthed, postAuthed } from "@/lib/session";
import {
  displayOf,
  escalationWords,
  stepWordsOf,
  stopLabel,
  wordsOf,
  type Display,
  type OfficerNight,
  type OfficerReport,
  type Stop,
  type Van,
} from "@/lib/night";
import { vanLegs, vanNow, type Leg } from "@/lib/vans";
import { TopBar } from "@/components/TopBar";
import { RoleGate } from "@/components/RoleGate";
import { ColdCheckLine } from "@/components/ColdCheckLine";
import { MapPanel, vanTone } from "@/components/MapPanel";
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
import { Icon } from "@/components/icons/Icon";
import { T, W } from "@/components/T";
import { Vignette } from "@/components/home/Vignettes";
import { Switcher } from "@/components/Switcher";
import { NightTally } from "@/components/control/NightTally";
import { useLang, type Words } from "@/lib/lang";
import { stepWordsBoth } from "@/lib/replay";

// Stops share one tag: SIMULATED on a simulated night, LIVE otherwise.
const stopsTag = (d: OfficerNight) => d.stops[0]?.tag ?? (d.run?.demo ? "SIMULATED" : "LIVE");

// A raised panel on the sunken desk: hairline ring, top highlight, soft shadow.
const PANEL =
  "rounded-panel bg-surface shadow-[var(--highlight),0_0_0_1px_var(--line),var(--sh-xs),0_4px_12px_-6px_rgba(16,42,68,0.08)]";
// The map fills the left side. The right side is one panel that follows the night.
const GRID =
  "mx-auto grid w-full max-w-[1600px] gap-3 p-3 max-lg:grid-cols-1 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_420px] lg:grid-rows-[minmax(0,1fr)]";
const MAP = `${PANEL} overflow-hidden max-lg:h-[300px] lg:min-h-0 [&>div]:min-h-0`;
const SIDE = `${PANEL} flex min-h-0 flex-col overflow-hidden`;
const WELL = "divide-y divide-line rounded-tile border border-line bg-surface-sunken";
const BODY = "flex min-h-0 flex-1 flex-col gap-5 overflow-auto p-4 max-lg:overflow-visible";
// The foot holds the action and never scrolls away. On a phone it sticks
// above the bottom bar while the panel is on screen.
const FOOT =
  "flex flex-col gap-3 border-t border-line bg-panel p-4 max-lg:sticky max-lg:bottom-0 max-lg:z-10 max-sm:bottom-[calc(60px+env(safe-area-inset-bottom))]";
const FILL = "flex min-h-0 flex-1 flex-col";
const SELECT =
  "type-body-sm h-9 rounded-control border border-line bg-surface px-2.5 text-text shadow-[var(--highlight),var(--sh-xs)] transition-colors duration-150 hover:border-line-strong";
const LABEL = "type-label flex items-center justify-between gap-2 text-text-2";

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
const URGENT: Display[] = ["escalated", "medical"];
const ENDED: Display[] = ["sheltered", "refused", "medical", "escalated"];
const people = (n: number): Words => ({
  en: `${n} ${n === 1 ? "person" : "people"}`,
  hi: `${n} ${n === 1 ? "व्यक्ति" : "लोग"}`,
});

export default function ControlPage() {
  return <RoleGate role="officer">{() => <Control />}</RoleGate>;
}

function Control() {
  const { data, error, mutate } = useSWR<OfficerNight>("/night", getAuthed, {
    refreshInterval: 5000,
  });
  const [selected, setSelected] = useState<string | null>(null);
  // The report the officer is looking at, shown on the map.
  const [focus, setFocus] = useState<string | null>(null);
  // The van the officer is following on the map.
  const [van, setVan] = useState<number | null>(null);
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
          <div className={MAP}>
            <Skeleton className="h-full rounded-none" />
          </div>
          <div className={SIDE}>
            <div className="flex flex-col gap-2 border-b border-line p-4">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-6 w-48" />
            </div>
            <div className="flex flex-1 flex-col gap-3 p-4">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
            <div className="border-t border-line p-4">
              <Skeleton className="h-11 w-full" />
            </div>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell
      night={data.night}
      centre={<ColdCheckLine check={data.coldCheck} compact />}
      demo={data.run?.demo === true}
    >
      <h1 className="sr-only">
        <T en="Control room" hi="कंट्रोल रूम" />
      </h1>
      {/* The top bar hides the cold check on small screens, so it sits here. */}
      <div className="px-3 pt-3 lg:hidden">
        <ColdCheckLine check={data.coldCheck} />
      </div>
      <div className={GRID}>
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
            van={van}
            onVan={setVan}
          />
        </section>
        <aside className={SIDE} aria-label="Tonight">
          <RightPanel
            data={data}
            selected={selected}
            onSelect={select}
            onBack={back}
            focus={focus}
            onFocus={setFocus}
            van={van}
            onVan={setVan}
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
      <main data-wide className="lg:flex lg:min-h-0 lg:flex-1 lg:flex-col max-sm:pb-[60px]">
        {children}
      </main>
    </div>
  );
}

// The head of the panel: a small label, the title and at most one status.
function PanelHead({
  eyebrow,
  title,
  status,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  status?: ReactNode;
}) {
  return (
    <header className="flex items-start justify-between gap-3 border-b border-line px-4 py-3.5">
      <div className="min-w-0">
        <p className="type-label text-text-3">{eyebrow}</p>
        <h2 className="type-title mt-0.5 text-balance">{title}</h2>
      </div>
      {status && <div className="mt-1 shrink-0">{status}</div>}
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

// A row of numbers in one well.
function Numbers({ items }: { items: { w: Words; v: ReactNode; tag?: ReactNode }[] }) {
  return (
    <dl
      className="grid shrink-0 divide-x divide-line overflow-hidden rounded-tile border border-line bg-surface-sunken"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((it) => (
        <div key={it.w.en} className="flex min-w-0 flex-col-reverse gap-0.5 px-3 py-2.5">
          <dt className="type-caption truncate text-text-2">
            <W w={it.w} />
          </dt>
          <dd className="type-title tabular-nums">
            {it.v}
            {it.tag}
          </dd>
        </div>
      ))}
    </dl>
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

type Tab = "vans" | "stops" | "reports";

function RightPanel({
  data,
  selected,
  onSelect,
  onBack,
  focus,
  onFocus,
  van,
  onVan,
  onDone,
}: {
  data: OfficerNight;
  selected: string | null;
  onSelect: (key: string) => void;
  onBack: () => void;
  focus: string | null;
  onFocus: (id: string | null) => void;
  van: number | null;
  onVan: (van: number | null) => void;
  onDone: (msg: Words) => Promise<unknown>;
}) {
  const run = data.run;
  const lang = useLang();
  const reduced = useReducedMotion();
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("vans");
  // An error belongs to the phase it happened in, so it is kept with that
  // phase and never shows above the next one.
  const planState = data.run?.planState ?? null;
  const [failed, setFailed] = useState<{ words: Words; phase: string | null } | null>(null);
  const err = failed && failed.phase === planState ? failed.words : null;
  const stops = data.stops;
  const pickedStop = useMemo(() => stops.find((s) => stopLabel(s) === selected), [stops, selected]);
  const revisitOf = (s: Stop) =>
    stops.find((x) => x.revisit && x.van === s.van && x.stop === s.stop);
  const total = stops.filter((s) => !s.revisit).reduce((n, s) => n + s.people, 0);
  const drive = data.vans.every((v) => v.route)
    ? data.vans.reduce((n, v) => n + (v.route?.minutes ?? 0), 0)
    : null;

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

  const vanList = (
    <ul className="flex flex-col gap-2.5" data-testid="van-list">
      {data.vans.map((v) => (
        <li key={v.van}>
          <VanCard
            van={v}
            legs={vanLegs(v, stops, data.shelters)}
            on={van === v.van}
            onClick={() => onVan(van === v.van ? null : v.van)}
          />
        </li>
      ))}
    </ul>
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
        reports={<ReportRows reports={data.reports} focus={focus} onFocus={onFocus} />}
        onStart={(body) =>
          act(() => postAuthed("/night/start", body), {
            en: "Night run started.",
            hi: "रात का रन शुरू हुआ।",
          })
        }
        closedBody={
          <>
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
            {stops.length > 0 && (
              <section className="flex flex-col gap-2">
                <h3 className={LABEL}>
                  <T en="Every stop" hi="हर स्टॉप" />
                </h3>
                <StopRows stops={stops} selected={selected} onSelect={onSelect} />
              </section>
            )}
          </>
        }
      />,
    );
  }

  if (run.planState === "planning") {
    return phase(
      "planning",
      <div className={FILL} data-testid="planning">
        <PanelHead
          eyebrow={<T en="Working on it" hi="काम चल रहा है" />}
          title={<T en="Building tonight's plan" hi="आज रात की योजना बन रही है" />}
        />
        <div className={BODY}>
          <p className="type-body-sm flex items-start gap-2.5 text-text-2">
            <span className="mt-[3px] shrink-0 text-brand">
              <Spinner />
            </span>
            <T
              en="Grouping reports, finding free beds and asking for drive times. This takes a few seconds."
              hi="सूचनाओं को जोड़ा जा रहा है, खाली बिस्तर ढूँढे जा रहे हैं और गाड़ी का समय पूछा जा रहा है। इसमें कुछ सेकंड लगते हैं।"
            />
          </p>
          <Skeleton className="h-[62px] w-full shrink-0 rounded-tile" />
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-28 w-full shrink-0 rounded-tile" />
          ))}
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
    return phase(
      "approval",
      <section className={FILL} data-testid="plan-card">
        <PanelHead
          eyebrow={<T en="Waiting for you" hi="आपकी मंज़ूरी का इंतज़ार" />}
          title={
            <>
              <T en="Tonight's plan" hi="आज रात की योजना" />
              <DataTag
                tag={stopsTag(data)}
                source="Built by Basera from tonight's reports and free beds"
              />
            </>
          }
          status={
            run.awaitDeadline && (
              <span className="rounded-full bg-waiting-tint px-3 py-1">
                <Countdown
                  deadline={run.awaitDeadline}
                  label={{ en: "Escalates in", hi: "ऊपर भेजने में" }}
                />
              </span>
            )
          }
        />
        <div className={BODY}>
          <Numbers
            items={[
              { w: { en: "Vans", hi: "वैन" }, v: data.vans.length },
              { w: { en: "Stops", hi: "स्टॉप" }, v: stops.filter((s) => !s.revisit).length },
              { w: { en: "People", hi: "लोग" }, v: total },
              {
                w: { en: "Drive, min", hi: "गाड़ी, मिनट" },
                v: drive ?? "–",
                tag: (
                  <DataTag
                    tag="ESTIMATE"
                    source="Drive times by car from Amazon Location, worked out when the plan was built"
                  />
                ),
              },
            ]}
          />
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
          <section className="flex flex-col gap-2">
            <h3 className={LABEL}>
              <T en="Each van's route" hi="हर वैन का रास्ता" />
            </h3>
            {vanList}
          </section>
          <p className="type-caption text-text-2">
            <T
              en="After you approve, each crew has 2 minutes to accept. A person counts as sheltered once the crew drops them at the shelter. A full shelter or no answer reroutes the van, then escalates."
              hi="मंज़ूरी के बाद हर क्रू के पास स्वीकार करने के लिए 2 मिनट हैं। क्रू जब किसी को आश्रय पहुँचाती है, तभी वह आश्रय में गिना जाता है। आश्रय भरा हो या जवाब न आए तो वैन का रास्ता बदलता है, फिर मामला ऊपर जाता है।"
            />
          </p>
        </div>
        <footer className={FOOT}>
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
    const base = stops.filter((s) => !s.revisit);
    const n = (d: Display) =>
      base.filter((s) => displayOf(s.state) === d).reduce((sum, s) => sum + s.people, 0);
    return phase(
      "overview",
      <div className={FILL}>
        <PanelHead
          eyebrow={<T en="Plan approved" hi="योजना मंज़ूर" />}
          title={<T en="Night in progress" hi="रात का काम जारी है" />}
        />
        <div className={BODY}>
          <Numbers
            items={[
              { w: { en: "People", hi: "लोग" }, v: total },
              { w: { en: "Sheltered", hi: "आश्रय में" }, v: n("sheltered") },
              {
                w: { en: "Still out", hi: "अभी बाहर" },
                v: base
                  .filter((s) => !ENDED.includes(displayOf(s.state)))
                  .reduce((sum, s) => sum + s.people, 0),
              },
              { w: { en: "Escalated", hi: "ऊपर भेजे" }, v: n("escalated") },
            ]}
          />
          {urgent.length > 0 && (
            <section className="flex flex-col gap-2">
              <h3 className={LABEL}>
                <T en="Needs you" hi="आपकी ज़रूरत है" />
              </h3>
              <ul className="flex flex-col gap-2">
                {urgent.map((s) => (
                  <li key={stopLabel(s)}>
                    <EscalationRow stop={s} onSelect={onSelect} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="flex flex-col gap-3">
            <Switcher
              size="sm"
              slide="control-tabs"
              label={lang === "hi" ? "वैन, स्टॉप या सूचनाएँ" : "Vans, stops or reports"}
              value={tab}
              onChange={setTab}
              options={[
                { value: "vans", label: <T en="Vans" hi="वैन" /> },
                { value: "stops", label: <T en="Stops" hi="स्टॉप" /> },
                { value: "reports", label: <T en="Reports" hi="सूचनाएँ" /> },
              ]}
            />
            {tab === "vans" ? (
              vanList
            ) : tab === "stops" ? (
              <StopRows stops={stops} selected={selected} onSelect={onSelect} />
            ) : (
              <ReportRows reports={data.reports} focus={focus} onFocus={onFocus} />
            )}
          </div>
        </div>
      </div>,
    );
  }

  const d = displayOf(pickedStop.state);
  const revisit = revisitOf(pickedStop);
  const spot = `${pickedStop.lat.toFixed(2)}, ${pickedStop.lng.toFixed(2)}`;
  const zone = pickedStop.zone ? `, ${pickedStop.zone}` : "";
  return phase(
    `stop-${stopLabel(pickedStop)}`,
    <section className={FILL} data-testid="stop-detail">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3.5">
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
              <DataTag tag={pickedStop.tag} source="Counted from tonight's reports" />
              <T
                en={`${people(pickedStop.people).en} near ${spot}${zone}`}
                hi={`${people(pickedStop.people).hi}, ${spot} के पास${zone}`}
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
                {pickedStop.shelter.driveMinutes} <T en="min" hi="मिनट" />
                <DataTag tag="ESTIMATE" source="Drive time by car from Amazon Location" />
              </span>
            )}
          </li>
          <li className="type-body-sm flex items-start gap-3 px-3 py-2.5">
            <Icon name="van" size={16} className="mt-[3px] shrink-0 text-text-2" />
            <T en={`Van ${pickedStop.van}`} hi={`वैन ${pickedStop.van}`} />
          </li>
        </ul>
        <section className="flex flex-col gap-3">
          <h3 className={LABEL}>
            <T en="Steps" hi="कदम" />
          </h3>
          <StepTrail stop={pickedStop} revisit={revisit} vertical />
        </section>
        <section className="flex flex-col gap-1">
          <h3 className={LABEL}>
            <T en="History" hi="इतिहास" />
          </h3>
          <ol className="flex flex-col">
            {[
              ...(pickedStop.history ?? []),
              ...(revisit?.history ?? []).map((h) => ({ ...h, revisit: true })),
            ].map((h, i) => (
              <li
                key={i}
                className="type-body-sm flex gap-3 border-b border-line py-2 last:border-b-0"
              >
                <span className="w-12 shrink-0 font-mono text-text-2">{istTime(h.at)}</span>
                <span>
                  {"revisit" in h && <T en="Revisit: " hi="दोबारा: " />}
                  <W
                    w={stepWordsBoth({
                      step: h.step,
                      reason: h.refusalReason ?? null,
                      revisit: "revisit" in h,
                    })}
                  />
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </section>,
  );
}

const LEG_DOT: Record<Leg["status"], string> = {
  done: "bg-text",
  now: "bg-waiting shadow-[0_0_0_4px_color-mix(in_srgb,var(--waiting)_22%,transparent)]",
  next: "bg-surface shadow-[inset_0_0_0_1.5px_var(--line-strong)]",
  skipped: "bg-surface shadow-[inset_0_0_0_1.5px_var(--line)]",
};

// One van: its colour, what it is doing now, and its route as a short list
// from the start shelter through each stop and shelter. Tapping it follows
// the van on the map.
function VanCard({
  van,
  legs,
  on,
  onClick,
}: {
  van: Van;
  legs: Leg[];
  on: boolean;
  onClick: () => void;
}) {
  const now = vanNow(van, legs);
  const tone = vanTone(van.van);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      data-testid="van-card"
      className={`flex w-full flex-col gap-3 rounded-tile border bg-surface p-3 text-left transition-[border-color,box-shadow] duration-150 ${
        on
          ? "border-transparent shadow-[0_0_0_2px_var(--brand)]"
          : "border-line hover:border-line-strong"
      }`}
    >
      <span className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-tile text-[#fff]"
          style={{ background: tone }}
        >
          <Icon name="van" size={20} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="type-body-sm font-[600]">
            <T en={`Van ${van.van}`} hi={`वैन ${van.van}`} />
            <span className="font-[400] text-text-2">
              {", "}
              <T
                en={`${van.stops} ${van.stops === 1 ? "stop" : "stops"}`}
                hi={`${van.stops} स्टॉप`}
              />
              {van.route && (
                <>
                  {", "}
                  <T
                    en={`${van.route.km} km, ${van.route.minutes} min`}
                    hi={`${van.route.km} किमी, ${van.route.minutes} मिनट`}
                  />
                  <DataTag tag="ESTIMATE" source="Drive time by car from Amazon Location" />
                </>
              )}
            </span>
            <DataTag tag={van.tag} />
          </span>
          <span
            className={`type-caption ${now.phase === "unaccepted" ? "text-escalated" : now.phase === "done" ? "text-text-2" : "text-waiting"}`}
          >
            <W w={now.words} />
          </span>
        </span>
        {now.phase === "accept" && van.awaitDeadline && (
          <span className="shrink-0 rounded-full bg-waiting-tint px-2.5 py-0.5">
            <Countdown deadline={van.awaitDeadline} label={{ en: "Left", hi: "बचा" }} />
          </span>
        )}
      </span>
      <ol className="relative ml-[15px] flex flex-col gap-2 border-l border-line pl-4">
        {legs.map((l) => (
          <li
            key={l.key}
            className={`type-caption relative flex items-baseline gap-2 ${
              l.status === "next" || l.status === "skipped" ? "text-text-3" : "text-text"
            } ${l.status === "now" ? "font-[600]" : ""}`}
          >
            <span
              aria-hidden="true"
              className={`absolute top-[5px] -left-[21px] size-2.5 rounded-full ${LEG_DOT[l.status]}`}
            />
            <span
              className={`min-w-0 flex-1 truncate ${l.status === "skipped" ? "line-through" : ""}`}
            >
              {l.kind === "start" ? (
                <T en={`Start, ${l.name || "base"}`} hi={`शुरुआत, ${l.name || "बेस"}`} />
              ) : l.kind === "stop" ? (
                <T
                  en={`Stop ${l.name}, ${people(l.stop!.people).en}`}
                  hi={`स्टॉप ${l.name}, ${people(l.stop!.people).hi}`}
                />
              ) : (
                <T en={`Drop at ${l.name}`} hi={`${l.name} पर पहुँचाना`} />
              )}
            </span>
            {l.status === "skipped" && l.stop && (
              <span className="shrink-0">
                <W w={wordsOf(displayOf(l.stop.state))} />
              </span>
            )}
            {l.time && l.status === "done" && (
              <span className="shrink-0 font-mono text-text-2">{istTime(l.time)}</span>
            )}
          </li>
        ))}
      </ol>
    </button>
  );
}

// Tonight's stops, escalations and medical handoffs first, in two lines each.
function StopRows({
  stops,
  selected,
  onSelect,
}: {
  stops: Stop[];
  selected: string | null;
  onSelect: (key: string) => void;
}) {
  const lang = useLang();
  const [show, setShow] = useState<"all" | "open" | "done">("all");
  const rows = stops
    .filter((s) => {
      const d = displayOf(s.state);
      return show === "all" || (show === "done" ? ENDED.includes(d) : !ENDED.includes(d));
    })
    .sort(
      (a, b) =>
        Number(!URGENT.includes(displayOf(a.state))) -
          Number(!URGENT.includes(displayOf(b.state))) ||
        a.van - b.van ||
        a.stop - b.stop ||
        Number(a.revisit) - Number(b.revisit),
    );
  return (
    <div className="flex flex-col gap-2">
      <Switcher
        size="sm"
        slide="control-stop-filter"
        label={lang === "hi" ? "कौन से स्टॉप" : "Which stops"}
        value={show}
        onChange={setShow}
        options={[
          { value: "all", label: <T en="All" hi="सभी" /> },
          { value: "open", label: <T en="Still out" hi="अभी बाहर" /> },
          { value: "done", label: <T en="Done" hi="पूरे" /> },
        ]}
      />
      {rows.length === 0 ? (
        <p className="type-body-sm py-3 text-text-2">
          <T en="No stops here." hi="यहाँ कोई स्टॉप नहीं।" />
        </p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-tile border border-line">
          {rows.map((s) => {
            const key = stopLabel(s);
            const d = displayOf(s.state);
            return (
              <li key={key} data-testid="register-row" data-stop={key} data-state={d}>
                <button
                  type="button"
                  aria-current={selected === key ? "true" : undefined}
                  onClick={() => onSelect(key)}
                  className={`flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left transition-colors duration-150 ${
                    selected === key ? "bg-surface-sunken" : "bg-surface hover:bg-panel"
                  }`}
                >
                  <StateGlyph state={d} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="type-body-sm">
                      <span className="font-mono font-[500]">{key}</span>
                      {s.revisit && (
                        <span className="text-text-2">
                          {" "}
                          <T en="revisit" hi="दोबारा" />
                        </span>
                      )}
                      <span className="text-text-2">
                        {", "}
                        <W w={people(s.people)} />
                      </span>
                      <DataTag tag={s.tag} />
                    </span>
                    <span className="type-caption truncate text-text-2">
                      {s.shelter?.name ?? <T en="No shelter" hi="कोई आश्रय नहीं" />}
                    </span>
                  </span>
                  <span className="type-caption shrink-0 text-right text-text-2">
                    {ENDED.includes(d) ? <W w={wordsOf(d)} /> : <W w={stepWordsOf(s)} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// Tonight's reports in two lines each. Picking one opens it on the map.
function ReportRows({
  reports,
  focus,
  onFocus,
}: {
  reports: OfficerReport[];
  focus: string | null;
  onFocus: (id: string | null) => void;
}) {
  // The three dots on a row open one choice, delete, which asks once more.
  const [menu, setMenu] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  const [at, setAt] = useState<{ top: number; right: number } | null>(null);
  const [gone, setGone] = useState<"busy" | "failed" | "kept" | null>(null);
  const remove = async (id: string) => {
    setGone("busy");
    try {
      await postAuthed(`/night/reports/${id}/delete`, {});
      if (focus === id) onFocus(null);
      setMenu(null);
      setGone(null);
      await refresh("/night");
    } catch (err) {
      // 409 means a crew may be on its way to this report.
      setGone((err as { status?: number }).status === 409 ? "kept" : "failed");
    }
  };
  if (reports.length === 0)
    return (
      <div className="flex flex-col items-center gap-3 rounded-tile border border-line bg-surface-sunken p-4 text-center">
        <div className="aspect-[16/9] w-[200px] overflow-hidden rounded-tile bg-brand-tint shadow-[0_0_0_1px_var(--line)]">
          <Vignette id="report" />
        </div>
        <p className="type-heading">
          <T en="No reports yet tonight" hi="आज रात अभी कोई सूचना नहीं" />
        </p>
        <p className="type-body-sm max-w-[34ch] text-text-2">
          <T
            en="When someone shares a location on the public page, it shows here and on the map."
            hi="जब कोई सार्वजनिक पेज पर जगह बताता है, तो वह यहाँ और नक्शे पर दिखती है।"
          />
        </p>
      </div>
    );
  const total = reports.reduce((n, r) => n + r.people, 0);
  return (
    <div className="flex flex-col gap-2" data-testid="report-list">
      <p className="type-caption text-text-2" data-testid="report-count">
        <T
          en={`${reports.length} ${reports.length === 1 ? "report" : "reports"}, ${people(total).en}`}
          hi={`${reports.length} सूचनाएँ, ${people(total).hi}`}
        />
        <DataTag
          tag={reports[0]?.tag ?? "LIVE"}
          source={{
            en: "Counted from tonight's reports on the public page",
            hi: "सार्वजनिक पेज पर आई आज रात की सूचनाओं से गिना गया",
          }}
        />
      </p>
      <ul className="divide-y divide-line overflow-hidden rounded-tile border border-line">
        {reports.map((r, i) => {
          const on = Boolean(r.id) && r.id === focus;
          return (
            <li key={r.id ?? `${r.at ?? ""}-${i}`} className="relative">
              <button
                type="button"
                disabled={!r.id}
                aria-pressed={on}
                onClick={() => r.id && onFocus(on ? null : r.id)}
                data-testid="report-locate"
                className={`flex min-h-14 w-full items-center gap-3 py-2 pr-12 pl-3 text-left transition-colors duration-150 ${
                  on ? "bg-brand-tint" : "bg-surface hover:bg-panel"
                }`}
              >
                <Icon name="pin-rounded" size={20} className="shrink-0 text-brand" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="type-body-sm truncate font-[500]">
                    {r.area ? (
                      <T en={`Near ${r.area}`} hi={`${r.area} के पास`} />
                    ) : (
                      <span className="font-mono">
                        {r.lat.toFixed(2)}, {r.lng.toFixed(2)}
                      </span>
                    )}
                  </span>
                  <span className="type-caption flex items-center gap-1.5 text-text-2">
                    {r.at && <span className="font-mono">{istTime(r.at)}</span>}
                    {r.hasNote && <Icon name="briefing" size={16} />}
                    {r.hasPhoto && <Icon name="camera" size={16} />}
                    {r.planned && <T en="In the plan" hi="योजना में" />}
                  </span>
                </span>
                <span className="type-heading shrink-0 tabular-nums">{r.people}</span>
                <span className="sr-only">
                  <W w={people(r.people)} />
                </span>
              </button>
              {r.id && (
                <button
                  type="button"
                  aria-expanded={menu === r.id}
                  data-testid="report-more"
                  onClick={(e) => {
                    // The menu floats over the page, hung from this button.
                    const box = e.currentTarget.getBoundingClientRect();
                    setAt({ top: box.bottom + 6, right: window.innerWidth - box.right });
                    setMenu(menu === r.id ? null : r.id!);
                    setSure(false);
                    setGone(null);
                  }}
                  className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-control text-text-2 transition-colors duration-150 hover:bg-surface-sunken hover:text-text"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
                    <circle cx="8" cy="3" r="1.4" />
                    <circle cx="8" cy="8" r="1.4" />
                    <circle cx="8" cy="13" r="1.4" />
                  </svg>
                  <span className="sr-only">
                    <T en="More for this report" hi="इस सूचना के और विकल्प" />
                  </span>
                </button>
              )}
              {r.id && menu === r.id && at && (
                <>
                  {/* A click anywhere else closes the menu. */}
                  <button
                    type="button"
                    aria-hidden
                    tabIndex={-1}
                    onClick={() => setMenu(null)}
                    className="fixed inset-0 z-40 cursor-default"
                  />
                  <div
                    role="menu"
                    data-testid="report-menu"
                    style={{ top: at.top, right: at.right }}
                    className="pop-in fixed z-50 flex w-[248px] origin-top-right flex-col gap-2 rounded-panel bg-surface p-1.5 shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-md)]"
                  >
                    {!sure ? (
                      <button
                        type="button"
                        role="menuitem"
                        data-testid="report-delete"
                        onClick={() => setSure(true)}
                        className="type-label flex h-10 w-full items-center gap-2.5 rounded-control px-2.5 text-escalated transition-colors duration-150 hover:bg-escalated-tint"
                      >
                        <Icon name="close" size={16} />
                        <T en="Delete this report" hi="यह सूचना हटाएँ" />
                      </button>
                    ) : (
                      <div className="flex flex-col gap-2.5 p-2">
                        <p className="type-label">
                          <T en="Delete this report?" hi="यह सूचना हटाएँ?" />
                        </p>
                        <p className="type-caption text-text-2">
                          <T
                            en="The report, its note and its photo are removed for good."
                            hi="सूचना, उसका नोट और उसकी फ़ोटो हमेशा के लिए हट जाएँगे।"
                          />
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={gone === "busy"}
                            data-testid="report-delete-yes"
                            onClick={() => void remove(r.id!)}
                            className="type-label flex h-9 flex-1 items-center justify-center gap-2 rounded-control bg-escalated px-3 text-on-state disabled:opacity-60"
                          >
                            {gone === "busy" && <Spinner />}
                            <T en="Delete" hi="हटाएँ" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setMenu(null)}
                            className="type-label h-9 flex-1 rounded-control px-3 text-text shadow-[0_0_0_1px_var(--line-strong)]"
                          >
                            <T en="Keep" hi="रहने दें" />
                          </button>
                        </div>
                        {gone === "kept" && (
                          <p role="alert" className="type-caption text-escalated">
                            <T
                              en="This report is in the run that is going now, so it stays."
                              hi="यह सूचना अभी चल रहे रन में है, इसलिए यह रहेगी।"
                            />
                          </p>
                        )}
                        {gone === "failed" && (
                          <p role="alert" className="type-caption text-escalated">
                            <T
                              en="That did not go through. Try again."
                              hi="यह नहीं हुआ। फिर कोशिश करें।"
                            />
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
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
  cancelled = false,
  reports,
  onStart,
  closedBody,
}: {
  busy: boolean;
  err: Words | null;
  closed: boolean;
  cancelled?: boolean;
  reports: ReactNode;
  onStart: (b: object) => void;
  closedBody?: ReactNode;
}) {
  const lang = useLang();
  const hi = lang === "hi";
  const [demo, setDemo] = useState(true);
  const [severity, setSeverity] = useState<"" | "mild" | "cold" | "severe">("");
  const [vans, setVans] = useState(2);
  // The start form is always shown, also after a closed run, with tonight's
  // reports below it. Earlier runs live on the Past nights page.
  const [fresh, setFresh] = useState(true);
  return (
    <section className={FILL} data-testid="start-run">
      {fresh ? (
        <PanelHead
          eyebrow={<T en="Before the night" hi="रात से पहले" />}
          title={<T en="Start tonight's run" hi="आज रात का रन शुरू करें" />}
        />
      ) : (
        <PanelHead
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
        {!fresh && closedBody}
        {cancelled && (
          <p className="type-body-sm shrink-0 rounded-tile border border-line bg-surface-sunken px-4 py-3 text-text-2">
            <T
              en="No van left and nobody was counted. Tonight's reports are waiting for the next plan."
              hi="कोई वैन नहीं निकली और किसी की गिनती नहीं हुई। आज रात की सूचनाएँ अगली योजना का इंतज़ार कर रही हैं।"
            />
          </p>
        )}
        <section className={`flex shrink-0 flex-col gap-2 ${fresh ? "" : "hidden"}`}>
          <h3 className={LABEL}>
            <T en="Run settings" hi="रन की सेटिंग" />
          </h3>
          <div className={WELL}>
            <label className={FIELD}>
              <Switch checked={demo} onChange={setDemo} />
              <span>
                <T
                  en="Simulated night, waits shortened to seconds"
                  hi="सिम्युलेटेड रात, इंतज़ार सेकंडों में"
                />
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
          <p className="type-caption text-text-2">
            <T
              en="The plan sends each van from the shelter nearest its first stop, to the nearest shelters with free beds."
              hi="योजना हर वैन को उसके पहले स्टॉप के सबसे पास वाले आश्रय से, खाली बिस्तर वाले सबसे पास के आश्रयों तक भेजती है।"
            />
          </p>
        </section>
        <section className="flex flex-col gap-2">
          <h3 className={LABEL}>
            <T en="Tonight's reports" hi="आज रात की सूचनाएँ" />
          </h3>
          {reports}
        </section>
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
