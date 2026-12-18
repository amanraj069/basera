"use client";

import { useCallback, useState } from "react";
import useSWR from "swr";
import { getAuthed, postAuthed } from "@/lib/session";
import { displayOf, stopLabel, type CrewRun, type Stop } from "@/lib/night";
import type { Tag } from "@/lib/api";
import { SHELL } from "@/components/Page";
import { TopBar } from "@/components/TopBar";
import { RoleGate } from "@/components/RoleGate";
import { ColdCheckLine } from "@/components/ColdCheckLine";
import { StepTrail } from "@/components/StepTrail";
import { StateGlyph, StateLabel } from "@/components/StateGlyph";
import { BigPrimary, CrewDecisions } from "@/components/DecisionButtons";
import { RefusalReasons } from "@/components/RefusalReasons";
import { MedicalHandoff } from "@/components/MedicalHandoff";
import { DataTag } from "@/components/DataTag";
import { BriefingCard } from "@/components/BriefingCard";
import { DemoBanner } from "@/components/DemoBanner";
import { EmptyState, ErrorState, Skeleton } from "@/components/States";
import { Toast } from "@/components/Toast";
import { T, W } from "@/components/T";
import type { Words } from "@/lib/lang";

export default function CrewPage() {
  return <RoleGate role="crew">{() => <Crew />}</RoleGate>;
}

interface Pin {
  id: string;
  lat: number;
  lng: number;
  note: string | null;
  people: number;
  tag: Tag;
}

function Crew() {
  const { data, error, mutate } = useSWR<CrewRun>("/crew/run", getAuthed, {
    refreshInterval: 5000,
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<Words | null>(null);
  const [reasonsFor, setReasonsFor] = useState<Stop | null>(null);
  const [medical, setMedical] = useState(false);
  const [toast, setToast] = useState<{ msg: Words; state: "waiting" | "sheltered" } | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  async function decide(key: string, outcome: string, reason?: string) {
    setBusy(true);
    setErr(null);
    try {
      await postAuthed("/decisions", { key, outcome, reason });
      await mutate();
      return true;
    } catch {
      setErr({
        en: "That did not go through. The wait may have ended. The screen updates in 5 seconds.",
        hi: "यह नहीं हुआ। इंतज़ार शायद खत्म हो गया। स्क्रीन 5 सेकंड में अपडेट होगी।",
      });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const demo = data?.run?.demo === true;
  const body = (() => {
    if (error && !data)
      return (
        <ErrorState>
          <T
            en="Your run did not load. Basera tries again every 5 seconds."
            hi="आपका रन लोड नहीं हुआ। बसेरा हर 5 सेकंड में फिर कोशिश करता है।"
          />
        </ErrorState>
      );
    if (!data)
      return (
        <div className="flex flex-col gap-4" data-testid="loading">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      );
    if (!data.van || data.stops.length === 0)
      return (
        <EmptyState>
          <T
            en="No run for your van yet tonight. It appears here when the officer approves the night plan."
            hi="आज रात आपकी वैन का अभी कोई रन नहीं है। अफ़सर के रात की योजना मंज़ूर करते ही यह यहाँ आएगा।"
          />
        </EmptyState>
      );
    const base = data.stops.filter((s) => !s.revisit).sort((a, b) => a.stop - b.stop);
    return (
      <div className="grid grid-cols-[minmax(0,400px)_minmax(0,1fr)] items-start gap-8 max-lg:grid-cols-1">
        <div className="flex flex-col gap-6 lg:sticky lg:top-24">
          <ColdCheckLine check={data.coldCheck} />
          <div className="flex items-center justify-between gap-3">
            <h1 className="type-title" data-testid="van-title">
              <T
                en={
                  <>
                    Van {data.van.van}, <span className="tabular-nums">{base.length}</span>{" "}
                    {base.length === 1 ? "stop" : "stops"}
                  </>
                }
                hi={
                  <>
                    वैन {data.van.van}, <span className="tabular-nums">{base.length}</span> स्टॉप
                  </>
                }
              />
            </h1>
            <DataTag tag={data.van.tag} align="end" source="Stops in tonight's approved plan" />
          </div>
          {data.briefing ? (
            <BriefingCard briefing={data.briefing} />
          ) : data.van.awaitKind === "accept" ? (
            <section className="card p-5">
              <p>
                <T
                  en="The Hindi briefing for this run appears here after you accept it."
                  hi="रन स्वीकार करने के बाद हिंदी ब्रीफ़िंग यहाँ आएगी।"
                />
              </p>
            </section>
          ) : (
            <section className="flex flex-col gap-3 card p-5" data-testid="briefing-loading">
              <p className="type-body-sm text-text-2">
                <T en="Writing tonight's briefing." hi="आज रात की ब्रीफ़िंग लिखी जा रही है।" />
              </p>
              <Skeleton className="h-11 w-40" />
              <Skeleton className="h-16 w-full" />
            </section>
          )}
        </div>
        <ol className="flex min-w-0 flex-col gap-4">
          {base.map((s) => (
            <StopCard
              key={stopLabel(s)}
              stop={s}
              revisit={data.stops.find((r) => r.revisit && r.stop === s.stop)}
            />
          ))}
        </ol>
      </div>
    );
  })();

  const van = data?.van;
  const current = data?.stops.find((s) => s.awaitKind === "atstop");
  const confirming = data?.stops.find((s) => s.awaitKind === "confirm");
  const severe = data?.run?.planSeverity === "severe";

  let sheet: React.ReactNode = null;
  if (van?.awaitKind === "accept" && van.awaitKey) {
    sheet = (
      <BigPrimary
        hi="रन स्वीकार करें"
        en="Accept run"
        disabled={busy}
        onClick={() => void decide(van.awaitKey!, "accepted")}
      />
    );
  } else if (current?.awaitKey) {
    sheet = (
      <>
        <p className="type-body-sm text-text-2">
          <T en="Stop" hi="स्टॉप" /> <span className="font-mono">{stopLabel(current)}</span>
        </p>
        <CrewDecisions
          pickedUp={{ disabled: busy, onClick: () => void decide(current.awaitKey!, "picked_up") }}
          refused={{ disabled: busy, onClick: () => setReasonsFor(current) }}
          doctor={{
            disabled: busy,
            onClick: () => {
              setMedical(true);
              void decide(current.awaitKey!, "medical");
            },
          }}
        />
      </>
    );
  } else if (confirming) {
    sheet = (
      <p className="flex items-start gap-2">
        <span className="mt-2">
          <StateGlyph state="waiting" />
        </span>
        <span>
          <T
            en={`Waiting for ${confirming.shelter?.name ?? "the shelter"} to confirm the bed.`}
            hi={`${confirming.shelter?.name ?? "आश्रय"} से बिस्तर की पुष्टि का इंतज़ार।`}
          />
        </span>
      </p>
    );
  }

  return (
    <>
      {demo && <DemoBanner />}
      <TopBar night={data?.night} role={<T fixed en="Crew" hi="क्रू" />} />
      <main className={`${SHELL} flex flex-col gap-6 pt-10 ${sheet ? "pb-[360px]" : "pb-20"}`}>
        {body}
        {err && (
          <ErrorState>
            <W w={err} />
          </ErrorState>
        )}
      </main>
      {sheet && (
        <div
          className="fixed inset-x-0 bottom-0 z-20 rounded-t-sheet border-t border-line bg-surface shadow-md"
          data-testid="crew-sheet"
        >
          <div className="mx-auto flex max-w-[560px] flex-col gap-3 p-4">{sheet}</div>
        </div>
      )}
      <RefusalReasons
        open={reasonsFor !== null}
        busy={busy}
        onClose={() => setReasonsFor(null)}
        onPick={async (reason) => {
          const stop = reasonsFor!;
          const ok = await decide(stop.awaitKey!, "refused", reason);
          setReasonsFor(null);
          if (ok && severe && !stop.revisit) {
            setToast({
              msg: demo
                ? {
                    en: "Revisit queued. In a simulated night it comes back in 1 minute.",
                    hi: "दोबारा जाना तय। सिम्युलेटेड रात में यह 1 मिनट में वापस आता है।",
                  }
                : { en: "Revisit at 02:00.", hi: "रात 2 बजे फिर आएँगे।" },
              state: "waiting",
            });
          }
        }}
      />
      <MedicalHandoff open={medical} onClose={() => setMedical(false)} />
      <Toast
        message={toast ? <W w={toast.msg} /> : null}
        state={toast?.state ?? "waiting"}
        onDone={clearToast}
      />
    </>
  );
}

function StopCard({ stop, revisit }: { stop: Stop; revisit?: Stop }) {
  const { data: pin, error } = useSWR<{ pins: Pin[] }>(
    `/stops/${stop.van}/${stop.stop}/pin`,
    getAuthed,
    { refreshInterval: 0 },
  );
  const d = displayOf(stop.state);
  return (
    <li
      className="flex flex-col gap-3 card p-5"
      data-testid="crew-stop"
      data-stop={stopLabel(stop)}
      data-state={d}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="type-heading">
          <T en="Stop" hi="स्टॉप" /> <span className="font-mono">{stop.stop}</span>
        </h2>
        <StateLabel state={d} />
      </div>
      {error ? (
        <ErrorState>
          <T
            en={`The exact pin did not load. The rounded spot is ${stop.lat.toFixed(2)}, ${stop.lng.toFixed(2)}.`}
            hi={`सही पिन लोड नहीं हुआ। गोल की हुई जगह ${stop.lat.toFixed(2)}, ${stop.lng.toFixed(2)} है।`}
          />
        </ErrorState>
      ) : !pin ? (
        <Skeleton className="h-12 w-full" />
      ) : (
        pin.pins.map((p) => (
          <div key={p.id} className="flex flex-col gap-1">
            <p className="type-body-sm flex flex-wrap items-center gap-2">
              <a href={`geo:${p.lat},${p.lng}`} className="font-mono underline underline-offset-4">
                {p.lat.toFixed(5)}, {p.lng.toFixed(5)}
              </a>
              <span className="text-text-2">
                <span className="tabular-nums">{p.people}</span>{" "}
                <T
                  en={p.people === 1 ? "person" : "people"}
                  hi={p.people === 1 ? "व्यक्ति" : "लोग"}
                />
              </span>
              <DataTag
                tag={p.tag}
                align="end"
                source="Reported on the public page tonight. Only your crew sees this pin."
              />
            </p>
            {p.note && <p data-testid="landmark-note">{p.note}</p>}
          </div>
        ))
      )}
      <p className="type-body-sm text-text-2">
        {stop.shelter ? (
          <>
            <T en="To" hi="आश्रय:" /> {stop.shelter.name}{" "}
            <span className="tabular-nums">{stop.shelter.driveMinutes}</span>{" "}
            <T en="min" hi="मिनट" />
          </>
        ) : (
          <T en="No shelter with beds" hi="बिस्तर वाला कोई आश्रय नहीं" />
        )}
      </p>
      <StepTrail stop={stop} revisit={revisit} vertical />
    </li>
  );
}
