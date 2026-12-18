"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import useSWR from "swr";
import { istTime } from "@/lib/api";
import { getAuthed, postAuthed } from "@/lib/session";
import { displayOf, stopLabel, type OfficerNight, type Stop } from "@/lib/night";
import { CONTAINER } from "@/components/Page";
import { TopBar } from "@/components/TopBar";
import { RoleGate } from "@/components/RoleGate";
import { ColdCheckLine } from "@/components/ColdCheckLine";
import { RegisterTable } from "@/components/RegisterTable";
import { MapPanel } from "@/components/MapPanel";
import { StepTrail } from "@/components/StepTrail";
import { Countdown } from "@/components/Countdown";
import { PrimaryButton } from "@/components/Buttons";
import { DataTag } from "@/components/DataTag";
import { DemoBanner } from "@/components/DemoBanner";
import { TallyCard } from "@/components/TallyCard";
import { StateLabel } from "@/components/StateGlyph";
import { EmptyState, ErrorState, Skeleton } from "@/components/States";
import { Toast } from "@/components/Toast";
import { T, W } from "@/components/T";
import { useLang, type Words } from "@/lib/lang";
import { stepWordsBoth } from "@/lib/replay";

// Stops share one tag: SIMULATED on a simulated night, LIVE otherwise.
const stopsTag = (d: OfficerNight) => d.stops[0]?.tag ?? (d.run?.demo ? "SIMULATED" : "LIVE");

export default function ControlPage() {
  return <RoleGate role="officer">{() => <Control />}</RoleGate>;
}

function Control() {
  const { data, error, mutate } = useSWR<OfficerNight>("/night", getAuthed, {
    refreshInterval: 5000,
  });
  const [selected, setSelected] = useState<string | null>(null);
  const [toast, setToast] = useState<Words | null>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const select = useCallback((k: string) => setSelected(k), []);

  if (error && !data) {
    return (
      <Shell>
        <div className={`${CONTAINER} py-10`}>
          <ErrorState>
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
        <div
          className="grid h-[calc(100vh-56px)] grid-cols-[360px_1fr_400px]"
          data-testid="loading"
        >
          <div className="flex flex-col gap-2 border-r border-line p-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
          <Skeleton className="h-full rounded-none" />
          <div className="flex flex-col gap-3 border-l border-line p-4">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </Shell>
    );
  }

  const run = data.run;
  return (
    <Shell
      night={data.night}
      centre={<ColdCheckLine check={data.coldCheck} compact />}
      demo={run?.demo === true}
    >
      <div className="grid h-[calc(100vh-56px)] grid-cols-[360px_1fr_400px] max-lg:h-auto max-lg:grid-cols-1">
        <aside
          className="flex min-h-0 flex-col border-r border-line bg-surface"
          aria-label="Tonight's stops"
        >
          <h2 className="type-heading flex items-center justify-between border-b border-line px-3 py-3">
            <T en="Tonight's stops" hi="आज रात के स्टॉप" />
            {data.stops.length > 0 && (
              <DataTag
                tag={stopsTag(data)}
                align="end"
                source="People per stop, counted from tonight's reports"
              />
            )}
          </h2>
          {data.stops.length === 0 ? (
            <div className="p-3">
              <EmptyState>
                <T
                  en="Stops appear here once a night run builds its plan from tonight's reports."
                  hi="रात का रन आज की सूचनाओं से योजना बनाते ही स्टॉप यहाँ दिखेंगे।"
                />
              </EmptyState>
            </div>
          ) : (
            <RegisterTable stops={data.stops} selected={selected} onSelect={select} />
          )}
        </aside>
        <section aria-label="Map" className="min-h-[320px]">
          <MapPanel
            shelters={data.shelters}
            stops={data.stops}
            selected={selected}
            onSelect={select}
          />
        </section>
        <aside
          className="flex min-h-0 flex-col gap-4 overflow-auto border-l border-line bg-surface p-4"
          aria-label="Selected"
        >
          <RightPanel
            data={data}
            selected={selected}
            onDone={(m) => {
              setToast(m);
              void mutate();
            }}
          />
        </aside>
      </div>
      <Toast message={toast ? <W w={toast} /> : null} state="sheltered" onDone={clearToast} />
    </Shell>
  );
}

function Shell({
  children,
  night,
  centre,
  demo = false,
}: {
  children: React.ReactNode;
  night?: string;
  centre?: React.ReactNode;
  demo?: boolean;
}) {
  return (
    <>
      {demo && <DemoBanner />}
      <TopBar night={night} role={<T fixed en="Officer" hi="अफ़सर" />} centre={centre} wide />
      <main>{children}</main>
    </>
  );
}

function RightPanel({
  data,
  selected,
  onDone,
}: {
  data: OfficerNight;
  selected: string | null;
  onDone: (msg: Words) => void;
}) {
  const run = data.run;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<Words | null>(null);
  const stops = data.stops;
  const pickedStop = useMemo(() => stops.find((s) => stopLabel(s) === selected), [stops, selected]);
  const revisitOf = (s: Stop) =>
    stops.find((x) => x.revisit && x.van === s.van && x.stop === s.stop);

  async function act(fn: () => Promise<unknown>, msg: Words) {
    setBusy(true);
    setErr(null);
    try {
      await fn();
      onDone(msg);
    } catch {
      setErr({
        en: "That did not go through. The wait may have ended. The screen updates in 5 seconds.",
        hi: "यह नहीं हुआ। इंतज़ार शायद खत्म हो गया। स्क्रीन 5 सेकंड में अपडेट होगी।",
      });
    } finally {
      setBusy(false);
    }
  }

  if (!run || run.planState === "closed") {
    return (
      <>
        {run?.outcome && <TallyCard outcome={run.outcome} tag={run.outcomeTag ?? "LIVE"} />}
        {run?.outcome && run.runId && (
          <Link
            href={`/night?date=${data.night}&run=${encodeURIComponent(run.runId)}`}
            className="type-body-sm self-start rounded-control font-[500] text-brand hover:underline"
          >
            <T en="Morning view and replay" hi="सुबह का नतीजा और रीप्ले" />
          </Link>
        )}
        <StartRun
          busy={busy}
          onStart={(body) =>
            act(() => postAuthed("/night/start", body), {
              en: "Night run started.",
              hi: "रात का रन शुरू हुआ।",
            })
          }
        />
        {err && (
          <ErrorState>
            <W w={err} />
          </ErrorState>
        )}
      </>
    );
  }
  if (run.planState === "planning") {
    return (
      <div className="flex flex-col gap-3" data-testid="planning">
        <h2 className="type-heading">
          <T en="Building tonight's plan" hi="आज रात की योजना बन रही है" />
        </h2>
        <p className="type-body-sm text-text-2">
          <T
            en="Grouping reports and asking for drive times. This takes a few seconds."
            hi="सूचनाओं को जोड़ा जा रहा है और गाड़ी का समय पूछा जा रहा है। इसमें कुछ सेकंड लगते हैं।"
          />
        </p>
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (run.planState === "awaiting_approval") {
    const people = stops.reduce((n, s) => n + s.people, 0);
    const shelters = new Set(stops.map((s) => s.shelter?.code).filter(Boolean)).size;
    return (
      <section className="flex flex-col gap-4" data-testid="plan-card">
        <h2 className="type-title flex items-center justify-between">
          <T en="Tonight's plan" hi="आज रात की योजना" />
          <DataTag
            tag={stopsTag(data)}
            align="end"
            source="Built by Basera from tonight's reports and free beds"
          />
        </h2>
        <dl className="grid grid-cols-2 gap-3">
          {(
            [
              [{ en: "Vans", hi: "वैन" }, data.vans.length],
              [{ en: "Stops", hi: "स्टॉप" }, stops.length],
              [{ en: "Shelters", hi: "आश्रय" }, shelters],
              [{ en: "People", hi: "लोग" }, people],
            ] as const
          ).map(([k, v]) => (
            <div key={k.en} className="flex flex-col">
              <dt className="type-label text-text-2">
                <W w={k} />
              </dt>
              <dd className="num-lg">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="type-body-sm flex items-center gap-2 text-text-2">
          <T
            en={`Severity used: ${run.planSeverity}`}
            hi={`इस्तेमाल हुई ठंड: ${
              run.planSeverity === "severe"
                ? "बहुत ठंडी"
                : run.planSeverity === "cold"
                  ? "ठंडी"
                  : "हल्की"
            }`}
          />
          {run.planSeverityTag && <DataTag tag={run.planSeverityTag} />}
        </p>
        <p className="type-label flex items-center justify-between text-text-2">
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
        <ul className="flex flex-col">
          {stops.map((s) => (
            <li
              key={stopLabel(s)}
              className="type-body-sm flex justify-between gap-3 border-b border-line py-2 last:border-b-0"
            >
              <span className="font-mono">{stopLabel(s)}</span>
              <span className="min-w-0 flex-1 truncate">
                {s.shelter?.name ?? <T en="No shelter with beds" hi="बिस्तर वाला कोई आश्रय नहीं" />}
              </span>
              <span className="font-mono text-text-2">
                {s.shelter ? (
                  <>
                    {s.shelter.driveMinutes} <T en="min" hi="मिनट" />
                  </>
                ) : (
                  ""
                )}
              </span>
            </li>
          ))}
        </ul>
        {run.awaitDeadline && (
          <Countdown deadline={run.awaitDeadline} label={{ en: "Escalates in", hi: "ऊपर भेजने में" }} />
        )}
        <PrimaryButton
          type="button"
          disabled={busy || !run.awaitKey}
          onClick={() =>
            act(() => postAuthed("/decisions", { key: run.awaitKey, outcome: "approved" }), {
              en: "Plan approved.",
              hi: "योजना मंज़ूर हुई।",
            })
          }
        >
          <T en="Approve plan" hi="योजना मंज़ूर करें" />
        </PrimaryButton>
        {err && (
          <ErrorState>
            <W w={err} />
          </ErrorState>
        )}
      </section>
    );
  }

  if (!pickedStop) {
    return (
      <EmptyState>
        <T
          en="The plan is approved. Select a stop on the left or on the map to see its steps."
          hi="योजना मंज़ूर है। कदम देखने के लिए बाईं ओर या नक्शे पर कोई स्टॉप चुनें।"
        />
      </EmptyState>
    );
  }
  const d = displayOf(pickedStop.state);
  return (
    <section className="flex flex-col gap-4" data-testid="stop-detail">
      <h2 className="type-title">
        <T en="Stop" hi="स्टॉप" /> {stopLabel(pickedStop)}
      </h2>
      <StateLabel state={d} />
      <p className="type-body-sm text-text-2">
        <DataTag tag={pickedStop.tag} source="Counted from tonight's reports" />{" "}
        <span className="font-mono">{pickedStop.people}</span>{" "}
        <T
          en={`${pickedStop.people === 1 ? "person" : "people"} near ${pickedStop.lat.toFixed(2)}, ${pickedStop.lng.toFixed(2)}, ${pickedStop.zone}. Van ${pickedStop.van}, ${pickedStop.crew}.`}
          hi={`${pickedStop.people === 1 ? "व्यक्ति" : "लोग"}, ${pickedStop.lat.toFixed(2)}, ${pickedStop.lng.toFixed(2)} के पास, ${pickedStop.zone}। वैन ${pickedStop.van}, ${pickedStop.crew}।`}
        />
      </p>
      <p className="type-body-sm">
        <T en="Going to" hi="जा रहे हैं:" />{" "}
        {pickedStop.shelter?.name ?? <T en="no shelter" hi="कोई आश्रय नहीं" />}{" "}
        {pickedStop.shelter && (
          <>
            <span className="font-mono text-text-2">
              {pickedStop.shelter.driveMinutes} <T en="min" hi="मिनट" />
            </span>{" "}
            <DataTag tag="ESTIMATE" source="Drive time by car from Amazon Location" />
          </>
        )}
      </p>
      <StepTrail stop={pickedStop} revisit={revisitOf(pickedStop)} />
      <h3 className="type-label text-text-2">
        <T en="History" hi="इतिहास" />
      </h3>
      <ol className="flex flex-col">
        {[
          ...(pickedStop.history ?? []),
          ...(revisitOf(pickedStop)?.history ?? []).map((h) => ({ ...h, revisit: true })),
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
              <span className="font-mono text-text-2">{istTime(h.at)}</span>
              <span>
                {"revisit" in h && <T en="Revisit: " hi="दोबारा: " />}
                <W w={w} />
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function StartRun({ busy, onStart }: { busy: boolean; onStart: (b: object) => void }) {
  const lang = useLang();
  const hi = lang === "hi";
  const [demo, setDemo] = useState(true);
  const [severity, setSeverity] = useState<"" | "mild" | "cold" | "severe">("");
  const [vans, setVans] = useState(2);
  const [plant, setPlant] = useState(false);
  return (
    <section className="flex flex-col gap-4" data-testid="start-run">
      <h2 className="type-heading">
        <T en="Start tonight's run" hi="आज रात का रन शुरू करें" />
      </h2>
      <p className="type-body-sm text-text-2">
        <T
          en="Builds a plan from tonight's reports. The night runs from 22:00 to 04:00 whatever the cold check says."
          hi="आज रात की सूचनाओं से योजना बनाता है। ठंड की जाँच कुछ भी कहे, रात 10 बजे से सुबह 4 बजे तक काम चलता है।"
        />
      </p>
      <label className="type-body-sm flex min-h-11 items-center gap-2">
        <input
          type="checkbox"
          checked={demo}
          onChange={(e) => setDemo(e.target.checked)}
          className="size-5 accent-[var(--text)]"
        />
        <T en="Simulated night, waits shortened to seconds" hi="सिम्युलेटेड रात, इंतज़ार सेकंडों में" />
      </label>
      {demo && (
        <label className="type-body-sm flex flex-col gap-1">
          <T en="Severity for this simulated night" hi="इस सिम्युलेटेड रात के लिए ठंड" />
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value as typeof severity)}
            className="min-h-11 rounded-control border border-line-strong bg-surface px-3 text-text"
          >
            <option value="">{hi ? "आज रात की ठंड की जाँच" : "Tonight's cold check"}</option>
            <option value="mild">{hi ? "हल्की, SIMULATED" : "Mild, SIMULATED"}</option>
            <option value="cold">{hi ? "ठंडी, SIMULATED" : "Cold, SIMULATED"}</option>
            <option value="severe">{hi ? "बहुत ठंडी, SIMULATED" : "Severe, SIMULATED"}</option>
          </select>
        </label>
      )}
      {demo && (
        <label className="type-body-sm flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            checked={plant}
            onChange={(e) => setPlant(e.target.checked)}
            className="size-5 accent-[var(--text)]"
          />
          <T
            en="Plant a wrong count in the briefing, to show the check"
            hi="जाँच दिखाने के लिए ब्रीफ़िंग में गलत संख्या डालें"
          />
        </label>
      )}
      <label className="type-body-sm flex flex-col gap-1">
        <T en="Vans out tonight" hi="आज रात कितनी वैन" />
        <select
          value={vans}
          onChange={(e) => setVans(Number(e.target.value))}
          className="min-h-11 rounded-control border border-line-strong bg-surface px-3 text-text"
        >
          <option value={1}>1</option>
          <option value={2}>2</option>
        </select>
      </label>
      <PrimaryButton
        type="button"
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
        <T en="Start night run" hi="रात का रन शुरू करें" />
      </PrimaryButton>
    </section>
  );
}
