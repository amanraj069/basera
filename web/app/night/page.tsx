"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { getJson, istTime, shortDate } from "@/lib/api";
import { displayOf, type ShelterMarker } from "@/lib/night";
import { stepWords, stepWordsBoth, stopsAt, type Replay, type SavedReplay } from "@/lib/replay";
import { T, W } from "@/components/T";
import { useLang } from "@/lib/lang";
import { SHELL } from "@/components/Page";
import { TopBar } from "@/components/TopBar";
import { DemoBanner } from "@/components/DemoBanner";
import { RegisterTable } from "@/components/RegisterTable";
import { MapPanel } from "@/components/MapPanel";
import { HotspotTable } from "@/components/HotspotTable";
import { TallyCard } from "@/components/TallyCard";
import { DataTag } from "@/components/DataTag";
import { StateGlyph } from "@/components/StateGlyph";
import { SecondaryButton } from "@/components/Buttons";
import { EmptyState, ErrorState, Skeleton } from "@/components/States";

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
            <ErrorState>
              <T
                en="Saved nights did not load. Refresh to try again."
                hi="सेव की गई रातें लोड नहीं हुईं। फिर से कोशिश करने के लिए पेज रीफ़्रेश करें।"
              />
            </ErrorState>
          </Pad>
        </Shell>
      );
    if (!saved || saved.replays.length > 0) return <Loading />;
    return (
      <Shell>
        <Pad>
          <EmptyState>
            <T
              en="No saved nights yet. A night is saved here when it closes at 04:00."
              hi="अभी कोई रात सेव नहीं हुई। रात सुबह 4 बजे खत्म होने पर यहाँ सेव होती है।"
            />
          </EmptyState>
        </Pad>
      </Shell>
    );
  }
  if (error) {
    return (
      <Shell night={date}>
        <Pad>
          <ErrorState>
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
          </ErrorState>
          <Link
            href="/night"
            className="type-body-sm self-start rounded-control font-[500] text-brand hover:underline"
          >
            <T en="Open the newest saved night" hi="सबसे नई सेव रात खोलें" />
          </Link>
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
  centre,
}: {
  children: React.ReactNode;
  night?: string;
  demo?: boolean;
  centre?: React.ReactNode;
}) {
  return (
    <>
      {demo && <DemoBanner />}
      <TopBar night={night} role={<T fixed en="Replay" hi="रीप्ले" />} centre={centre} wide />
      <main>{children}</main>
    </>
  );
}

const Pad = ({ children }: { children: React.ReactNode }) => (
  <div className={`${SHELL} flex flex-col gap-4 py-10`}>{children}</div>
);

function Loading() {
  return (
    <Shell>
      <div className={`${SHELL} flex flex-col gap-4 pt-6`} data-testid="loading">
        <Skeleton className="h-16 w-full" />
        <div className="grid h-[600px] grid-cols-[420px_1fr_380px] gap-4 max-lg:grid-cols-1">
          <Skeleton className="h-full" />
          <Skeleton className="h-full" />
          <Skeleton className="h-full" />
        </div>
      </div>
    </Shell>
  );
}

function ReplayView({ replay, runs }: { replay: Replay; runs: SavedReplay[] }) {
  const events = replay.events;
  const router = useRouter();
  // How many steps have happened. Opens at the end of the night.
  const [shown, setShown] = useState(events.length);
  const [selected, setSelected] = useState<string | null>(null);
  const select = useCallback((k: string) => setSelected(k), []);
  useEffect(() => setShown(replay.events.length), [replay]);

  const at = shown > 0 ? events[shown - 1]!.at : null;
  const stops = useMemo(() => stopsAt(replay.stops, at), [replay.stops, at]);
  const current = shown > 0 ? events[shown - 1]! : null;
  const first = events[0]?.at;
  const last = events.at(-1)?.at;
  const span = first && last ? Date.parse(last) - Date.parse(first) || 1 : 1;
  const ended = replay.outcome !== null;
  const lang = useLang();

  return (
    <Shell
      night={replay.night}
      demo={replay.tag === "SIMULATED"}
      centre={
        replay.severity ? (
          <span className="type-body-sm text-text-2">
            <T
              en={`Cold check for this night: ${replay.severity}`}
              hi={`इस रात की ठंड: ${
                replay.severity === "severe"
                  ? "बहुत ठंडी"
                  : replay.severity === "cold"
                    ? "ठंडी"
                    : "हल्की"
              }`}
            />
          </span>
        ) : null
      }
    >
      <div className={`${SHELL} flex flex-col gap-4 pt-6`}>
        <section aria-labelledby="replay-label" className="card flex flex-col gap-4 px-5 py-4">
          <div className="flex flex-wrap items-center gap-3">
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
            {replay.severity && (
              <span className="type-body-sm text-text-2">
                <T
                  en={`Severity ${replay.severity}`}
                  hi={`ठंड: ${
                    replay.severity === "severe"
                      ? "बहुत ठंडी"
                      : replay.severity === "cold"
                        ? "ठंडी"
                        : "हल्की"
                  }`}
                />
              </span>
            )}
            {runs.length > 1 && (
              <label className="type-body-sm ml-auto flex items-center gap-2 text-text-2">
                <T en="Run" hi="रन" />
                <select
                  value={replay.runId}
                  onChange={(e) =>
                    router.replace(
                      `/night?date=${replay.night}&run=${encodeURIComponent(e.target.value)}`,
                    )
                  }
                  className="min-h-8 rounded-control border border-line-strong bg-surface px-2 text-text"
                >
                  {runs.map((r) => (
                    <option key={r.runId} value={r.runId}>
                      {r.savedAt ? istTime(r.savedAt) : r.runId} {r.tag}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {events.length === 0 ? (
            <EmptyState>
              <T
                en="This run has no steps yet. They appear here as the night goes on."
                hi="इस रन में अभी कोई कदम नहीं है। रात आगे बढ़ने पर वे यहाँ दिखेंगे।"
              />
            </EmptyState>
          ) : (
            <>
              <div className="relative">
                <div
                  className="pointer-events-none absolute inset-x-2 top-1/2 h-1.5"
                  aria-hidden="true"
                >
                  {events.map((e, i) => (
                    <span
                      key={i}
                      className={`absolute top-0 size-1.5 -translate-x-1/2 rounded-full ${i < shown ? "bg-text-2" : "bg-line-strong"}`}
                      style={{
                        left: `${((Date.parse(e.at) - Date.parse(first!)) / span) * 100}%`,
                        marginTop: 6,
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
                  className="scrubber w-full"
                  data-testid="scrubber"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="type-mono text-text-2">{first ? istTime(first) : ""}</span>
                <SecondaryButton
                  type="button"
                  onClick={() => setShown((n) => Math.max(0, n - 1))}
                  disabled={shown === 0}
                >
                  <T en="Previous step" hi="पिछला कदम" />
                </SecondaryButton>
                <SecondaryButton
                  type="button"
                  onClick={() => setShown((n) => Math.min(events.length, n + 1))}
                  disabled={shown === events.length}
                >
                  <T en="Next step" hi="अगला कदम" />
                </SecondaryButton>
                <p
                  className="type-body-sm flex min-w-0 flex-1 items-center gap-2"
                  aria-live="polite"
                  data-testid="current-step"
                >
                  {current ? (
                    <>
                      <StateGlyph
                        state={current.state ? displayOf(current.state) : "not_started"}
                      />
                      <span className="font-mono">{istTime(current.at)}</span>
                      <span className="truncate">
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
                <span className="type-mono text-text-2">{last ? istTime(last) : ""}</span>
              </div>
            </>
          )}
        </section>

        <div className="grid h-[600px] grid-cols-[420px_minmax(0,1fr)_380px] gap-4 max-xl:grid-cols-[360px_minmax(0,1fr)] max-lg:h-auto max-lg:grid-cols-1">
          <aside
            className="card flex min-h-0 flex-col overflow-hidden"
            aria-label={lang === "hi" ? "इस समय के स्टॉप" : "Stops at this point"}
          >
            <h2 className="type-heading border-b border-line px-4 py-3">
              <T en="Stops at this point" hi="इस समय के स्टॉप" />
            </h2>
            {stops.length === 0 ? (
              <div className="p-3">
                <EmptyState>
                  <T en="Stops appear once the plan is built." hi="योजना बनते ही स्टॉप दिखेंगे।" />
                </EmptyState>
              </div>
            ) : (
              <RegisterTable stops={stops} selected={selected} onSelect={select} />
            )}
          </aside>
          <section aria-label="Map" className="card min-h-[320px] overflow-hidden">
            <MapPanel
              shelters={replay.shelters as ShelterMarker[]}
              stops={stops}
              selected={selected}
              onSelect={select}
            />
          </section>
          <aside
            className="card flex min-h-0 flex-col overflow-hidden max-xl:col-span-full max-xl:h-[420px]"
            aria-label={lang === "hi" ? "अब तक के कदम" : "Steps so far"}
          >
            <h2 className="type-heading flex items-center justify-between border-b border-line px-4 py-3">
              <T en="Steps so far" hi="अब तक के कदम" />
              <span className="type-mono text-text-2">
                {shown} / {events.length}
              </span>
            </h2>
            <ol className="min-h-0 overflow-auto px-4" data-testid="step-log">
              {events
                .slice(0, shown)
                .map((e, i) => ({ e, i }))
                .reverse()
                .map(({ e, i }) => (
                  <li
                    key={i}
                    className="flex items-center gap-3 border-b border-line py-2 last:border-b-0"
                    data-step={e.step}
                  >
                    <StateGlyph state={e.state ? displayOf(e.state) : "not_started"} />
                    <span className="type-mono text-text-2">{istTime(e.at)}</span>
                    <span className="type-body-sm min-w-0 flex-1">
                      <span className="font-mono">
                        {e.van}.{e.stop}
                      </span>
                      {e.revisit && <T en=" revisit" hi=" दोबारा" />} <W w={stepWordsBoth(e)} />
                    </span>
                    <DataTag tag={e.tag} align="end" />
                  </li>
                ))}
            </ol>
          </aside>
        </div>
      </div>

      <section
        aria-labelledby="morning-label"
        className={`${SHELL} flex flex-col gap-6 pt-16 pb-24`}
        data-testid="morning-view"
      >
        <h2 id="morning-label" className="type-title">
          <T en="Morning view" hi="सुबह का नतीजा" />
        </h2>
        {!ended ? (
          <EmptyState>
            <T
              en="The morning view appears when the night closes at 04:00."
              hi="सुबह का नतीजा रात सुबह 4 बजे खत्म होने पर दिखता है।"
            />
          </EmptyState>
        ) : (
          <>
            <TallyCard outcome={replay.outcome!} tag={replay.outcomeTag ?? replay.tag} />
            {replay.hotspots.length === 0 ? (
              <EmptyState>
                <T
                  en="Nobody refused a bed this night, so there are no refusal hotspots."
                  hi="इस रात किसी ने बिस्तर से मना नहीं किया, इसलिए मना करने वाले इलाके नहीं हैं।"
                />
              </EmptyState>
            ) : (
              <HotspotTable hotspots={replay.hotspots} />
            )}
          </>
        )}
      </section>
    </Shell>
  );
}
