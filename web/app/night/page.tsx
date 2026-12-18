"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { getJson, istTime, shortDate } from "@/lib/api";
import { displayOf, type ShelterMarker } from "@/lib/night";
import { stepWords, stopsAt, type Replay, type SavedReplay } from "@/lib/replay";
import { TopBar } from "@/components/TopBar";
import { ColdCheckLine } from "@/components/ColdCheckLine";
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
            <ErrorState>Saved nights did not load. Refresh to try again.</ErrorState>
          </Pad>
        </Shell>
      );
    if (!saved || saved.replays.length > 0) return <Loading />;
    return (
      <Shell>
        <Pad>
          <EmptyState>
            No saved nights yet. A night is saved here when it closes at 04:00.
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
            {(error as { status?: number }).status === 404
              ? `No night run was saved for ${shortDate(date)}.`
              : "The replay did not load. Refresh to try again."}
          </ErrorState>
          <Link href="/night" className="type-body-sm underline underline-offset-4">
            Open the newest saved night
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
      <TopBar night={night} role="Replay" centre={centre} wide />
      <main>{children}</main>
    </>
  );
}

const Pad = ({ children }: { children: React.ReactNode }) => (
  <div className="flex max-w-[640px] flex-col gap-4 p-6">{children}</div>
);

function Loading() {
  return (
    <Shell>
      <div className="flex flex-col gap-4 p-4" data-testid="loading">
        <Skeleton className="h-16 w-full" />
        <div className="grid h-[560px] grid-cols-[360px_1fr_400px] gap-4">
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

  return (
    <Shell
      night={replay.night}
      demo={replay.tag === "SIMULATED"}
      centre={<ColdCheckLine check={replay.coldCheck} compact />}
    >
      <section
        aria-labelledby="replay-label"
        className="flex flex-col gap-3 border-b border-line bg-surface px-4 py-3"
      >
        <div className="flex flex-wrap items-center gap-3">
          <h1 id="replay-label" className="type-heading">
            Night replay, {shortDate(replay.night)}
          </h1>
          <DataTag
            tag={replay.tag}
            source={
              replay.demo
                ? "A demo night saved when it closed"
                : "A real night saved when it closed"
            }
          />
          {replay.severity && (
            <span className="type-body-sm text-text-2">Severity {replay.severity}</span>
          )}
          {runs.length > 1 && (
            <label className="type-body-sm ml-auto flex items-center gap-2 text-text-2">
              Run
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
          <EmptyState>This run has no steps yet. They appear here as the night goes on.</EmptyState>
        ) : (
          <>
            <div className="relative h-4" aria-hidden="true">
              {events.map((e, i) => (
                <span
                  key={i}
                  className={`absolute top-0 h-4 w-px ${i < shown ? "bg-text" : "bg-line-strong"}`}
                  style={{ left: `${((Date.parse(e.at) - Date.parse(first!)) / span) * 100}%` }}
                />
              ))}
            </div>
            <input
              type="range"
              min={0}
              max={events.length}
              value={shown}
              onChange={(e) => setShown(Number(e.target.value))}
              aria-label="Replay position, in steps"
              aria-valuetext={
                current ? `${istTime(current.at)}, ${stepWords(current)}` : "Before the first step"
              }
              className="w-full accent-[var(--text)]"
              data-testid="scrubber"
            />
            <div className="flex flex-wrap items-center gap-3">
              <span className="type-mono text-text-2">{first ? istTime(first) : ""}</span>
              <SecondaryButton
                type="button"
                onClick={() => setShown((n) => Math.max(0, n - 1))}
                disabled={shown === 0}
              >
                Previous step
              </SecondaryButton>
              <SecondaryButton
                type="button"
                onClick={() => setShown((n) => Math.min(events.length, n + 1))}
                disabled={shown === events.length}
              >
                Next step
              </SecondaryButton>
              <p
                className="type-body-sm flex min-w-0 flex-1 items-center gap-2"
                aria-live="polite"
                data-testid="current-step"
              >
                {current ? (
                  <>
                    <StateGlyph state={current.state ? displayOf(current.state) : "not_started"} />
                    <span className="font-mono">{istTime(current.at)}</span>
                    <span className="truncate">
                      Van {current.van}, stop {current.van}.{current.stop}
                      {current.revisit ? " revisit" : ""}: {stepWords(current)}
                    </span>
                  </>
                ) : (
                  <span className="text-text-2">Before the first step</span>
                )}
              </p>
              <span className="type-mono text-text-2">{last ? istTime(last) : ""}</span>
            </div>
          </>
        )}
      </section>

      <div className="grid h-[560px] grid-cols-[360px_1fr_400px] max-lg:h-auto max-lg:grid-cols-1">
        <aside
          className="flex min-h-0 flex-col border-r border-line bg-surface"
          aria-label="Stops at this point"
        >
          <h2 className="type-heading border-b border-line px-3 py-3">Stops at this point</h2>
          {stops.length === 0 ? (
            <div className="p-3">
              <EmptyState>Stops appear once the plan is built.</EmptyState>
            </div>
          ) : (
            <RegisterTable stops={stops} selected={selected} onSelect={select} />
          )}
        </aside>
        <section aria-label="Map" className="min-h-[320px]">
          <MapPanel
            shelters={replay.shelters as ShelterMarker[]}
            stops={stops}
            selected={selected}
            onSelect={select}
          />
        </section>
        <aside
          className="flex min-h-0 flex-col border-l border-line bg-surface"
          aria-label="Steps so far"
        >
          <h2 className="type-heading flex items-center justify-between border-b border-line px-4 py-3">
            Steps so far
            <span className="type-mono text-text-2">
              {shown} of {events.length}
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
                    {e.revisit ? " revisit" : ""} {stepWords(e)}
                  </span>
                  <DataTag tag={e.tag} align="end" />
                </li>
              ))}
          </ol>
        </aside>
      </div>

      <section
        aria-labelledby="morning-label"
        className="flex max-w-[960px] flex-col gap-6 px-4 py-10"
        data-testid="morning-view"
      >
        <h2 id="morning-label" className="type-title">
          Morning view
        </h2>
        {!ended ? (
          <EmptyState>The morning view appears when the night closes at 04:00.</EmptyState>
        ) : (
          <>
            {replay.hotspots.length === 0 ? (
              <EmptyState>
                Nobody refused a bed this night, so there are no refusal hotspots.
              </EmptyState>
            ) : (
              <HotspotTable hotspots={replay.hotspots} />
            )}
            <div className="max-w-[480px]">
              <TallyCard outcome={replay.outcome!} tag={replay.outcomeTag ?? replay.tag} />
            </div>
          </>
        )}
      </section>
    </Shell>
  );
}
