"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { getJson, istTime, shortDate } from "@/lib/api";
import { displayOf, type Display, type ShelterMarker } from "@/lib/night";
import { stepWords, stepWordsBoth, stopsAt, type Replay, type SavedReplay } from "@/lib/replay";
import { T, W } from "@/components/T";
import { useLang } from "@/lib/lang";
import { SHELL } from "@/components/Page";
import { TopBar } from "@/components/TopBar";
import { DemoBanner } from "@/components/DemoBanner";
import { MapPanel } from "@/components/MapPanel";
import { DataTag } from "@/components/DataTag";
import { StateGlyph, StateIcon } from "@/components/StateGlyph";
import { Button, SecondaryLink, Spinner } from "@/components/Buttons";
import { Skeleton } from "@/components/States";
import { Snowflake } from "@/components/Snowflake";
import { Arrow } from "@/components/Arrow";
import { Icon } from "@/components/icons/Icon";
import { ISLAND } from "@/components/field/Screen";
import { PANEL, SceneState, SceneTile } from "@/components/night/Scenes";
import { StopsTable } from "@/components/night/StopsTable";
import { MorningTally } from "@/components/night/MorningTally";
import { Hotspots } from "@/components/night/Hotspots";

// Stops, map and steps side by side. At the owner's width all three fit
// above the fold, under the deck.
const STAGE =
  "grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,372px)_minmax(0,1fr)] min-[1120px]:h-[calc(100dvh-266px)] min-[1120px]:max-h-[640px] min-[1120px]:min-h-[400px] min-[1120px]:grid-cols-[372px_minmax(0,1fr)_300px] xl:grid-cols-[420px_minmax(0,1fr)_360px]";

// The colour each step leaves on the scrubber.
const TICK: Record<Display, string> = {
  sheltered: "var(--sheltered)",
  waiting: "var(--waiting)",
  escalated: "var(--escalated)",
  refused: "var(--refused)",
  medical: "var(--escalated)",
  revisit: "var(--waiting)",
  not_started: "var(--text-3)",
};

// The range input with a clear track, so the fill and the ticks drawn under
// it show through and only the thumb sits on top.
const RANGE =
  "relative block h-4 w-full cursor-pointer appearance-none rounded-full bg-transparent [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-brand [&::-moz-range-thumb]:shadow-[0_0_0_2px_var(--surface),0_0_0_5px_var(--brand-tint)] [&::-moz-range-track]:h-4 [&::-moz-range-track]:bg-transparent [&::-webkit-slider-runnable-track]:h-4 [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-brand [&::-webkit-slider-thumb]:shadow-[0_0_0_2px_var(--surface),0_0_0_5px_var(--brand-tint)] [&::-webkit-slider-thumb]:transition-shadow [&::-webkit-slider-thumb]:duration-150 active:[&::-webkit-slider-thumb]:shadow-[0_0_0_2px_var(--surface),0_0_0_7px_var(--brand-tint)]";

export default function NightPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Night />
    </Suspense>
  );
}

function Night() {
  const params = useSearchParams();
  const router = useRouter();
  const date = params.get("date");
  const run = params.get("run");
  const { data: saved, error: listError } = useSWR<{ replays: SavedReplay[] }>("/replays", getJson);

  // With no date, open the newest saved night.
  useEffect(() => {
    if (!date && saved?.replays[0]) {
      const r = saved.replays[0];
      router.replace(`/night?date=${r.night}&run=${encodeURIComponent(r.runId)}`);
    }
  }, [date, saved, router]);

  const key = date ? `/replay/${date}${run ? `?run=${encodeURIComponent(run)}` : ""}` : null;
  const { data, error } = useSWR<Replay>(key, getJson);

  if (!date) {
    if (listError)
      return (
        <Shell>
          <Pad>
            <SceneState scene="quiet" role="alert">
              <T
                en="Saved nights did not load. Refresh to try again."
                hi="सेव की गई रातें लोड नहीं हुईं। फिर से कोशिश करने के लिए पेज रीफ़्रेश करें।"
              />
            </SceneState>
          </Pad>
        </Shell>
      );
    if (!saved || saved.replays.length > 0) return <Loading />;
    return (
      <Shell>
        <Pad>
          <SceneState
            scene="quiet"
            action={
              <SecondaryLink size="sm" href="/">
                <T en="Back to home" hi="होम पर वापस" />
              </SecondaryLink>
            }
          >
            <T
              en="No saved nights yet. A night is saved here when it closes at 04:00."
              hi="अभी कोई रात सेव नहीं हुई। रात सुबह 4 बजे खत्म होने पर यहाँ सेव होती है।"
            />
          </SceneState>
        </Pad>
      </Shell>
    );
  }
  if (error) {
    return (
      <Shell night={date}>
        <Pad>
          <SceneState
            scene="quiet"
            role="alert"
            action={
              <SecondaryLink size="sm" href="/night">
                <T en="Open the newest saved night" hi="सबसे नई सेव रात खोलें" />
              </SecondaryLink>
            }
          >
            {(error as { status?: number }).status === 404 ? (
              <T
                en={`No night run was saved for ${shortDate(date)}.`}
                hi={`${shortDate(date)} के लिए कोई रात का रन सेव नहीं हुआ।`}
              />
            ) : (
              <T
                en="The replay did not load. Refresh to try again."
                hi="रीप्ले लोड नहीं हुआ। फिर से कोशिश करने के लिए पेज रीफ़्रेश करें।"
              />
            )}
          </SceneState>
        </Pad>
      </Shell>
    );
  }
  if (!data) return <Loading />;
  const sameNight = (saved?.replays ?? []).filter((r) => r.night === date);
  return <ReplayView replay={data} runs={sameNight} />;
}

function Shell({
  children,
  night,
  demo = false,
}: {
  children: React.ReactNode;
  night?: string;
  demo?: boolean;
}) {
  return (
    <>
      {demo && <DemoBanner />}
      <TopBar night={night} role={<T fixed en="Replay" hi="रीप्ले" />} wide />
      <main>{children}</main>
    </>
  );
}

const Pad = ({ children }: { children: React.ReactNode }) => (
  <div className={`${SHELL} py-10`}>
    <div className="mx-auto flex max-w-[720px] flex-col gap-4">{children}</div>
  </div>
);

// The same shape as the page: the deck, then the three panels.
function Loading() {
  return (
    <Shell>
      <div className={`${SHELL} flex flex-col gap-3 pt-4 pb-4`} data-testid="loading">
        <Skeleton className="h-[136px] w-full rounded-panel" />
        <p className="type-caption flex items-center justify-center gap-2 text-text-3">
          <Spinner />
          <T en="Opening the saved night" hi="सेव की गई रात खुल रही है" />
        </p>
        <div className={STAGE}>
          <Skeleton className="h-full min-h-[300px] rounded-panel" />
          <Skeleton className="h-full min-h-[300px] rounded-panel" />
          <Skeleton className="h-full min-h-[300px] rounded-panel max-[1119px]:md:col-span-2" />
        </div>
      </div>
    </Shell>
  );
}

const SEVERITY: Record<string, { en: string; hi: string }> = {
  severe: { en: "Severe cold", hi: "कड़ी ठंड" },
  cold: { en: "Cold night", hi: "ठंडी रात" },
  mild: { en: "Mild night", hi: "हल्की रात" },
};

const POINTS = [
  {
    en: "Sheltered only once the crew drops them at the shelter",
    hi: "आश्रय में तभी जब क्रू उन्हें आश्रय पहुँचा दे",
  },
  {
    en: "A medical handoff is never counted as sheltered",
    hi: "मेडिकल मदद को आश्रय में कभी नहीं गिना जाता",
  },
  {
    en: "Refusals are kept by area and reason, never by person",
    hi: "मना करने की गिनती इलाके और वजह से रखी जाती है, व्यक्ति से नहीं",
  },
];

function ReplayView({ replay, runs }: { replay: Replay; runs: SavedReplay[] }) {
  const events = replay.events;
  const router = useRouter();
  // How many steps have happened. Opens at the end of the night.
  const [shown, setShown] = useState(events.length);
  const [selected, setSelected] = useState<string | null>(null);
  // On a phone only one of the two lists shows at a time.
  const [tab, setTab] = useState<"stops" | "steps">("stops");
  const select = useCallback((k: string) => setSelected(k), []);
  useEffect(() => setShown(replay.events.length), [replay]);

  const at = shown > 0 ? events[shown - 1]!.at : null;
  const stops = useMemo(() => stopsAt(replay.stops, at), [replay.stops, at]);
  const current = shown > 0 ? events[shown - 1]! : null;
  const first = events[0]?.at;
  const last = events.at(-1)?.at;
  const ended = replay.outcome !== null;
  const lang = useLang();
  // Counted from the stops as they stand. Medical is kept apart.
  const inside = stops.filter((s) => s.state === "sheltered").reduce((n, s) => n + s.people, 0);
  const medical = stops.filter((s) => s.state === "medical").reduce((n, s) => n + s.people, 0);
  const severity = replay.severity ? SEVERITY[replay.severity] : undefined;
  const part = events.length ? shown / events.length : 0;

  return (
    <Shell night={replay.night} demo={replay.tag === "SIMULATED"}>
      <div className={`${SHELL} flex flex-col gap-3 pt-4`}>
        <section
          aria-labelledby="replay-label"
          className="card flex flex-col gap-2.5 px-5 py-3.5 max-sm:px-4"
        >
          <div className="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-2">
            <h1 id="replay-label" className="type-title">
              <T en="Night replay," hi="रात का रीप्ले," /> {shortDate(replay.night)}
            </h1>
            <DataTag
              tag={replay.tag}
              source={
                replay.demo
                  ? "A simulated night saved when it closed"
                  : "A real night saved when it closed"
              }
            />
            {severity && (
              <span
                className={`type-label inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 shadow-[0_0_0_1px_var(--line)] ${replay.severity === "severe" ? "bg-waiting-tint text-waiting" : "bg-brand-tint text-brand"}`}
              >
                <Snowflake size={14} />
                <T en={severity.en} hi={severity.hi} />
              </span>
            )}
            {runs.length > 1 && (
              <label className="type-caption ml-auto flex items-center gap-2 text-text-2">
                <T en="Run" hi="रन" />
                <select
                  value={replay.runId}
                  onChange={(e) =>
                    router.replace(
                      `/night?date=${replay.night}&run=${encodeURIComponent(e.target.value)}`,
                    )
                  }
                  className="type-label h-8 rounded-full border border-line bg-surface px-3 text-text shadow-[var(--highlight),var(--sh-xs)]"
                >
                  {runs.map((r) => (
                    <option key={r.runId} value={r.runId}>
                      {r.savedAt ? istTime(r.savedAt) : r.runId} {r.tag}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <a
              href="#morning"
              className={`group type-label inline-flex items-center gap-1.5 rounded-control text-brand hover:text-brand-hover max-sm:hidden ${runs.length > 1 ? "" : "ml-auto"}`}
            >
              <T en="Morning count" hi="सुबह की गिनती" />
              <Arrow className="rotate-90" />
            </a>
          </div>

          {events.length === 0 ? (
            <SceneState scene="plan" small inside>
              <T
                en="This run has no steps yet. They appear here as the night goes on."
                hi="इस रन में अभी कोई कदम नहीं है। रात आगे बढ़ने पर वे यहाँ दिखेंगे।"
              />
            </SceneState>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <span className="type-mono text-text-3">{first ? istTime(first) : ""}</span>
                <div className="relative min-w-0 flex-1">
                  {/* The track, the part already played and one tick a step. */}
                  <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                    <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-line" />
                    <span
                      className="absolute top-1/2 left-0 h-1 -translate-y-1/2 rounded-full bg-brand"
                      style={{ width: `calc(8px + (100% - 16px) * ${part})` }}
                    />
                    {events.length <= 80 &&
                      events.map((e, i) => (
                        <span
                          key={i}
                          className={`absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_0_1.5px_var(--surface)] ${i < shown ? "" : "bg-line-strong"}`}
                          style={{
                            left: `calc(8px + (100% - 16px) * ${(i + 1) / events.length})`,
                            background:
                              i < shown
                                ? TICK[e.state ? displayOf(e.state) : "not_started"]
                                : undefined,
                          }}
                        />
                      ))}
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={events.length}
                    value={shown}
                    onChange={(e) => setShown(Number(e.target.value))}
                    aria-label={lang === "hi" ? "रीप्ले की जगह, कदमों में" : "Replay position, in steps"}
                    aria-valuetext={
                      current
                        ? `${istTime(current.at)}, ${stepWordsBoth(current)[lang]}`
                        : lang === "hi"
                          ? "पहले कदम से पहले"
                          : "Before the first step"
                    }
                    className={RANGE}
                    data-testid="scrubber"
                  />
                </div>
                <span className="type-mono text-text-3">{last ? istTime(last) : ""}</span>
              </div>
              <div className="flex items-center gap-2 max-sm:flex-wrap">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="max-sm:flex-1"
                  onClick={() => setShown((n) => Math.max(0, n - 1))}
                  disabled={shown === 0}
                >
                  <Icon name="chevron-left" size={16} />
                  <T en="Previous step" hi="पिछला कदम" />
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="max-sm:flex-1"
                  onClick={() => setShown((n) => Math.min(events.length, n + 1))}
                  disabled={shown === events.length}
                >
                  <T en="Next step" hi="अगला कदम" />
                  <Icon name="chevron-right" size={16} />
                </Button>
                <p
                  className="type-body-sm flex min-h-9 min-w-0 flex-1 items-center gap-2.5 rounded-control bg-surface-sunken px-3 shadow-[inset_0_1px_2px_rgba(16,42,68,0.08)] max-sm:basis-full max-sm:items-start max-sm:py-2"
                  aria-live="polite"
                  data-testid="current-step"
                >
                  {current ? (
                    <>
                      <StateIcon state={current.state ? displayOf(current.state) : "not_started"} />
                      <span className="font-mono font-[500]">{istTime(current.at)}</span>
                      <span className="min-w-0 truncate max-sm:whitespace-normal">
                        <T
                          en={`Van ${current.van}, stop ${current.van}.${current.stop}${current.revisit ? " revisit" : ""}: ${stepWords(current)}`}
                          hi={`वैन ${current.van}, स्टॉप ${current.van}.${current.stop}${current.revisit ? " दोबारा" : ""}: ${stepWordsBoth(current).hi}`}
                        />
                      </span>
                    </>
                  ) : (
                    <span className="text-text-2">
                      <T en="Before the first step" hi="पहले कदम से पहले" />
                    </span>
                  )}
                </p>
                <span className="type-caption whitespace-nowrap text-text-3 tabular-nums max-sm:w-full max-sm:text-center">
                  <T en={`${shown} of ${events.length}`} hi={`${events.length} में से ${shown}`} />
                </span>
              </div>
            </>
          )}
        </section>

        <div className={STAGE}>
          <div
            role="group"
            aria-label={lang === "hi" ? "सूचियाँ" : "Lists"}
            className="inline-flex w-full rounded-full bg-surface-sunken p-1 shadow-[inset_0_1px_2px_rgba(16,42,68,0.08),0_0_0_1px_var(--line)] md:hidden"
          >
            {(
              [
                ["stops", "Stops", "स्टॉप", stops.length],
                ["steps", "Steps", "कदम", shown],
              ] as const
            ).map(([id, en, hi, n]) => (
              <button
                key={id}
                type="button"
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
                className={`type-label inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full transition-colors duration-150 ${tab === id ? "bg-surface text-text shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-xs)]" : "text-text-2"}`}
              >
                <T en={en} hi={hi} />
                <span className="type-caption text-text-3 tabular-nums">{n}</span>
              </button>
            ))}
          </div>

          <aside
            className={`${PANEL} flex min-h-0 flex-col overflow-hidden max-md:max-h-[420px] max-[1119px]:md:h-[440px] ${tab === "stops" ? "" : "max-md:hidden"}`}
            aria-label={lang === "hi" ? "इस समय के स्टॉप" : "Stops at this point"}
          >
            {stops.length === 0 ? (
              <>
                <h2 className="type-heading flex h-11 shrink-0 items-center border-b border-line px-4">
                  <T en="Stops at this point" hi="इस समय के स्टॉप" />
                </h2>
                <SceneState scene="plan" small inside>
                  <T en="Stops appear once the plan is built." hi="योजना बनते ही स्टॉप दिखेंगे।" />
                </SceneState>
              </>
            ) : (
              <StopsTable
                stops={stops}
                selected={selected}
                onSelect={select}
                lead={
                  <h2 className="type-heading truncate">
                    <T en="Stops at this point" hi="इस समय के स्टॉप" />
                  </h2>
                }
              />
            )}
          </aside>

          <section
            aria-label="Map"
            className={`${PANEL} relative min-h-[300px] overflow-hidden max-md:order-first max-md:h-[320px] max-[1119px]:md:h-[440px]`}
          >
            <MapPanel
              shelters={replay.shelters as ShelterMarker[]}
              stops={stops}
              selected={selected}
              onSelect={select}
              overlay={
                // What the night has come to at this step.
                <div aria-live="off" className={`${ISLAND} px-3.5 py-2.5`}>
                  <p className="flex items-baseline gap-2">
                    <span className="num-lg">{inside}</span>
                    <span className="type-body-sm text-text-2">
                      <T en="people inside so far" hi="लोग अब तक अंदर" />
                    </span>
                    <DataTag
                      tag={replay.tag}
                      source={
                        replay.demo
                          ? "A saved night replayed from its events. People and reports are simulated."
                          : undefined
                      }
                    />
                  </p>
                  <p className="type-caption text-text-2">
                    <T
                      en={`Medical handoff ${medical}, not counted as sheltered`}
                      hi={`मेडिकल मदद ${medical}, आश्रय में नहीं गिने गए`}
                    />
                  </p>
                </div>
              }
            />
          </section>

          <aside
            className={`${PANEL} flex min-h-0 flex-col overflow-hidden max-md:max-h-[420px] max-[1119px]:md:col-span-2 max-[1119px]:md:h-[320px] ${tab === "steps" ? "" : "max-md:hidden"}`}
            aria-label={lang === "hi" ? "अब तक के कदम" : "Steps so far"}
          >
            <div className="flex h-11 shrink-0 items-center justify-between border-b border-line px-4">
              <h2 className="type-heading">
                <T en="Steps so far" hi="अब तक के कदम" />
              </h2>
              <span className="type-caption text-text-3 tabular-nums">
                {shown} / {events.length}
              </span>
            </div>
            {shown === 0 && (
              <p className="type-body-sm m-auto p-6 text-center text-text-2">
                <T en="Steps appear here as the night goes on." hi="रात आगे बढ़ने पर कदम यहाँ दिखेंगे।" />
              </p>
            )}
            <ol
              className={`min-h-0 overflow-auto rounded-control px-2 py-1 focus-visible:outline-2 focus-visible:outline-brand [mask-image:linear-gradient(to_bottom,#000_92%,transparent)] ${shown === 0 ? "hidden" : "flex-1"}`}
              data-testid="step-log"
              // The list scrolls, so the keyboard must be able to reach it.
              tabIndex={0}
              aria-label={lang === "hi" ? "रात के कदम" : "Steps of the night"}
            >
              {events
                .slice(0, shown)
                .map((e, i) => ({ e, i }))
                .reverse()
                .map(({ e, i }) => {
                  const newest = i === shown - 1;
                  return (
                    <li
                      key={i}
                      className={`flex items-start gap-2.5 rounded-control px-2 py-1.5 ${newest ? "row-in bg-brand-tint shadow-[0_0_0_1px_var(--line)]" : ""}`}
                      data-step={e.step}
                    >
                      <span className="mt-[7px] inline-flex">
                        <StateGlyph state={e.state ? displayOf(e.state) : "not_started"} />
                      </span>
                      <span className={`type-mono ${newest ? "text-text-2" : "text-text-3"}`}>
                        {istTime(e.at)}
                      </span>
                      <span className="type-body-sm min-w-0 flex-1">
                        <span className="font-mono">
                          {e.van}.{e.stop}
                        </span>
                        {e.revisit && <T en=" revisit" hi=" दोबारा" />} <W w={stepWordsBoth(e)} />
                      </span>
                      <DataTag tag={e.tag} align="end" />
                    </li>
                  );
                })}
            </ol>
          </aside>
        </div>
      </div>

      <section
        id="morning"
        aria-labelledby="morning-label"
        className={`${SHELL} grid scroll-mt-20 items-start gap-12 pt-14 pb-20 max-lg:gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]`}
        data-testid="morning-view"
      >
        <div className="flex min-w-0 flex-col items-start">
          <SceneTile scene="tally" className="aspect-[16/9] w-full max-w-[480px] rounded-[20px]" />
          <p className="type-label mt-7 text-text-3">
            <T en="At 04:00" hi="सुबह 4 बजे" />
          </p>
          <h2 id="morning-label" className="type-title mt-1.5">
            <T en="The morning count" hi="सुबह की गिनती" />
          </h2>
          <p className="type-body mt-2.5 max-w-[46ch] text-text-2">
            <T
              en="Every number here is counted by code from the stops of the night."
              hi="यहाँ की हर संख्या रात के स्टॉप से कोड ने गिनी है।"
            />
          </p>
          <ul className="mt-6 flex flex-col gap-3">
            {POINTS.map((p) => (
              <li key={p.en} className="type-body-sm flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-px grid size-6 shrink-0 rotate-[60deg] place-items-center rounded-full bg-brand-tint text-brand shadow-[var(--highlight),0_0_0_1px_var(--line),0_0_12px_-2px_var(--glow)]"
                >
                  <Snowflake size={18} />
                </span>
                <span className="pt-0.5">
                  <W w={p} />
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          {!ended ? (
            <SceneState scene="tally">
              <T
                en="The morning view appears when the night closes at 04:00."
                hi="सुबह का नतीजा रात सुबह 4 बजे खत्म होने पर दिखता है।"
              />
            </SceneState>
          ) : (
            <>
              <MorningTally outcome={replay.outcome!} tag={replay.outcomeTag ?? replay.tag} />
              {replay.hotspots.length === 0 ? (
                <SceneState scene="bed" small>
                  <T
                    en="Nobody refused a bed this night, so there are no refusal hotspots."
                    hi="इस रात किसी ने बिस्तर से मना नहीं किया, इसलिए मना करने वाले इलाके नहीं हैं।"
                  />
                </SceneState>
              ) : (
                <Hotspots hotspots={replay.hotspots} />
              )}
            </>
          )}
        </div>
      </section>
    </Shell>
  );
}
