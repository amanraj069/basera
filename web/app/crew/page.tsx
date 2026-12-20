"use client";

import dynamic from "next/dynamic";
import { useCallback, useState, type ReactNode } from "react";
import useSWR from "swr";
import { getAuthed, postAuthed } from "@/lib/session";
import { displayOf, stopLabel, type CrewRun, type Display, type Stop } from "@/lib/night";
import type { Tag } from "@/lib/api";
import { SHELL } from "@/components/Page";
import { TopBar } from "@/components/TopBar";
import { RoleGate } from "@/components/RoleGate";
import { ColdCheckLine } from "@/components/ColdCheckLine";
import { StateLabel } from "@/components/StateGlyph";
import { BigPrimary, CrewDecisions, DropDecisions } from "@/components/DecisionButtons";
import { RefusalReasons } from "@/components/RefusalReasons";
import { MedicalHandoff, type MedicalStatus } from "@/components/MedicalHandoff";
import { DataTag } from "@/components/DataTag";
import { BriefingCard } from "@/components/BriefingCard";
import { Countdown } from "@/components/Countdown";
import { DemoBanner } from "@/components/DemoBanner";
import { ErrorState, Skeleton, StaleNote } from "@/components/States";
import { Spinner } from "@/components/Buttons";
import { Icon } from "@/components/icons/Icon";
import { FieldToast, PANEL, SceneEmpty, WELL } from "@/components/field/Screen";
import { T, W } from "@/components/T";
import { useLang, type Words } from "@/lib/lang";

const SpotMap = dynamic(() => import("@/components/field/SpotMap"), { ssr: false });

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
  // A short lived link to the photo of the spot, faces already covered.
  photoUrl?: string | null;
}

type Pending = "accepted" | "picked_up" | "refused" | "medical" | "bed_given" | "not_arrived";

// One bar per stop in the head. The route list carries the words.
const PIP: Record<Display, string> = {
  sheltered: "bg-sheltered",
  waiting: "bg-waiting",
  revisit: "bg-waiting",
  refused: "bg-refused",
  medical: "bg-escalated",
  escalated: "bg-escalated",
  not_started: "bg-line-strong",
};

const ENDED: Display[] = ["sheltered", "refused", "medical", "escalated"];
const people = (n: number): Words => ({
  en: `${n} ${n === 1 ? "person" : "people"}`,
  hi: `${n} ${n === 1 ? "व्यक्ति" : "लोग"}`,
});

// The action area of the Now card. On a phone it docks above the bottom bar.
const DOCK =
  "border-t border-line bg-panel p-4 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 max-lg:rounded-t-sheet max-lg:border-t-0 max-lg:bg-surface/95 max-lg:pb-[max(16px,env(safe-area-inset-bottom))] max-lg:shadow-[0_0_0_1px_var(--line-strong),var(--sh-md)] max-lg:backdrop-blur-xl max-sm:bottom-[calc(60px+env(safe-area-inset-bottom))] max-sm:pb-4";

function Crew() {
  const { data, error, mutate } = useSWR<CrewRun>("/crew/run", getAuthed, {
    refreshInterval: 5000,
  });
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [err, setErr] = useState<Words | null>(null);
  const [reasonsFor, setReasonsFor] = useState<Stop | null>(null);
  // The sheet opens at once so Call 112 is never held up by the network.
  // It says the handoff is logged only after the save went through.
  const [medical, setMedical] = useState<MedicalStatus | null>(null);
  const [toast, setToast] = useState<{ msg: Words; state: "waiting" | "sheltered" } | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  async function decide(key: string, outcome: Pending, reason?: string) {
    setBusy(true);
    setPending(outcome);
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
      setPending(null);
    }
  }

  const demo = data?.run?.demo === true;
  const severe = data?.run?.planSeverity === "severe";
  const van = data?.van;
  const stops = data?.stops ?? [];
  const base = stops.filter((s) => !s.revisit).sort((a, b) => a.stop - b.stop);
  const atStop = stops.find((s) => s.awaitKind === "atstop");
  const atShelter = stops.find((s) => s.awaitKind === "confirm");
  const accepting = van?.awaitKind === "accept" && van.awaitKey ? van : null;
  // The dock only shows while there is something to tap.
  const docked = Boolean(accepting || atStop?.awaitKey || atShelter?.awaitKey);

  const oops = err && (
    <div className="row-in">
      <ErrorState>
        <W w={err} />
      </ErrorState>
    </div>
  );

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
        <div className="flex flex-col gap-6" data-testid="loading">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-7 w-56" />
          </div>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
            <Skeleton className="h-[420px] w-full rounded-panel max-lg:h-[320px]" />
            <Skeleton className="h-[220px] w-full rounded-panel" />
          </div>
        </div>
      );
    if (!data.van || base.length === 0)
      return (
        <SceneEmpty
          fill
          scene="plan"
          title={<T en="No run yet tonight" hi="आज रात अभी कोई रन नहीं" />}
          points={[
            <T key="a" en="The officer approves the night plan" hi="अफ़सर रात की योजना मंज़ूर करते हैं" />,
            <T
              key="b"
              en="You have 2 minutes to accept the run here"
              hi="आपके पास यहाँ रन स्वीकार करने के लिए 2 मिनट हैं"
            />,
            <T
              key="c"
              en="The briefing plays in Hindi in the van"
              hi="ब्रीफ़िंग वैन में हिंदी में सुनाई देती है"
            />,
          ]}
        >
          <T
            en="No run for your van yet tonight. It appears here when the officer approves the night plan."
            hi="आज रात आपकी वैन का अभी कोई रन नहीं है। अफ़सर के रात की योजना मंज़ूर करते ही यह यहाँ आएगा।"
          />
        </SceneEmpty>
      );

    const total = base.reduce((n, s) => n + s.people, 0);
    const shelters = new Set(base.map((s) => s.shelter?.code).filter(Boolean)).size;
    const done = base.filter((s) => ENDED.includes(displayOf(s.state))).length;
    return (
      <>
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <p className="type-label text-text-3">
              <T en="Van crew" hi="वैन क्रू" />
            </p>
            <h1 className="type-title mt-1 text-balance" data-testid="van-title">
              <T
                en={`Van ${data.van.van}, ${base.length} ${base.length === 1 ? "stop" : "stops"}`}
                hi={`वैन ${data.van.van}, ${base.length} स्टॉप`}
              />
              <DataTag tag={data.van.tag} source="Stops in tonight's approved plan" />
            </h1>
          </div>
          <div className="flex min-w-0 flex-col gap-2 sm:items-end">
            <div className="flex items-center gap-3">
              <div className="flex gap-1" aria-hidden="true">
                {base.map((s) => (
                  <span
                    key={stopLabel(s)}
                    className={`h-1.5 w-8 rounded-full transition-colors duration-[240ms] ${PIP[displayOf(s.state)]}`}
                  />
                ))}
              </div>
              <span className="type-caption text-text-2">
                <T en={`${done} of ${base.length} done`} hi={`${base.length} में से ${done} पूरे`} />
              </span>
            </div>
            <div className="max-w-[440px] [&_.truncate]:whitespace-normal sm:text-right">
              <ColdCheckLine check={data.coldCheck} compact />
            </div>
          </div>
        </header>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section
            className={`${PANEL} flex flex-col overflow-hidden lg:col-start-1`}
            data-testid="crew-now"
            aria-label="Now"
          >
            {accepting ? (
              <>
                <NowHead
                  label={<T en="New run" hi="नया रन" />}
                  title={<T en="Accept tonight's run" hi="आज रात का रन स्वीकार करें" />}
                  status={
                    accepting.awaitDeadline && (
                      <Countdown
                        deadline={accepting.awaitDeadline}
                        label={{ en: "Backup crew in", hi: "बैकअप क्रू को" }}
                      />
                    )
                  }
                />
                <div className="flex flex-col gap-4 p-4">
                  <dl className="grid grid-cols-3 divide-x divide-line overflow-hidden rounded-tile border border-line bg-surface-sunken">
                    {(
                      [
                        [{ en: "Stops", hi: "स्टॉप" }, base.length],
                        [{ en: "People", hi: "लोग" }, total],
                        [{ en: "Shelters", hi: "आश्रय" }, shelters],
                      ] as const
                    ).map(([k, v]) => (
                      <div key={k.en} className="flex flex-col-reverse gap-0.5 px-4 py-3">
                        <dt className="type-caption text-text-2">
                          <W w={k} />
                        </dt>
                        <dd className="type-title tabular-nums">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="type-body-sm text-text-2">
                    <T
                      en="Accept to get the exact spots and the Hindi briefing. If nobody accepts in 2 minutes, the run goes to the backup crew."
                      hi="सही जगहें और हिंदी ब्रीफ़िंग पाने के लिए स्वीकार करें। 2 मिनट में कोई स्वीकार न करे तो रन बैकअप क्रू को जाता है।"
                    />
                  </p>
                </div>
                <div className={DOCK} data-testid="crew-sheet">
                  <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 lg:max-w-none">
                    {oops}
                    <BigPrimary
                      hi="रन स्वीकार करें"
                      en="Accept run"
                      disabled={busy}
                      wait={pending === "accepted"}
                      onClick={() => void decide(accepting.awaitKey!, "accepted")}
                    />
                  </div>
                </div>
              </>
            ) : atStop ? (
              <AtStop
                stop={atStop}
                of={base.length}
                dock={
                  atStop.awaitKey && (
                    <div className={DOCK} data-testid="crew-sheet">
                      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 lg:max-w-none">
                        {oops}
                        <CrewDecisions
                          pending={
                            pending === "picked_up" ||
                            pending === "refused" ||
                            pending === "medical"
                              ? pending
                              : null
                          }
                          pickedUp={{
                            disabled: busy,
                            onClick: () => void decide(atStop.awaitKey!, "picked_up"),
                          }}
                          refused={{ disabled: busy, onClick: () => setReasonsFor(atStop) }}
                          doctor={{
                            disabled: busy,
                            onClick: () => {
                              setMedical("saving");
                              void decide(atStop.awaitKey!, "medical").then((ok) =>
                                setMedical((m) => (m ? (ok ? "logged" : "failed") : m)),
                              );
                            },
                          }}
                        />
                      </div>
                    </div>
                  )
                }
              />
            ) : atShelter ? (
              <>
                <NowHead
                  label={
                    <T
                      en={`Stop ${atShelter.stop}, picked up`}
                      hi={`स्टॉप ${atShelter.stop}, गाड़ी में`}
                    />
                  }
                  title={
                    <T
                      en={`Take ${people(atShelter.people).en} to ${atShelter.shelter?.name ?? "the shelter"}`}
                      hi={`${people(atShelter.people).hi} को ${atShelter.shelter?.name ?? "आश्रय"} ले जाएँ`}
                    />
                  }
                  status={
                    atShelter.awaitDeadline && (
                      <Countdown
                        deadline={atShelter.awaitDeadline}
                        label={{ en: "Reroutes in", hi: "आगे भेजने में" }}
                      />
                    )
                  }
                />
                <div className="flex flex-col gap-4 p-4">
                  <ul className={`${WELL} divide-y divide-line`}>
                    <li className="type-body-sm flex items-center gap-3 px-3 py-2.5">
                      <Icon name="shelter" size={16} className="shrink-0 text-text-2" />
                      <span className="min-w-0 flex-1">
                        {atShelter.shelter?.name}
                        {atShelter.shelter?.zone && (
                          <span className="text-text-2">, {atShelter.shelter.zone}</span>
                        )}
                      </span>
                      {atShelter.shelter && (
                        <span className="shrink-0 font-mono text-text-2">
                          {atShelter.shelter.driveMinutes} <T en="min" hi="मिनट" />
                          <DataTag tag="ESTIMATE" source="Drive time by car from Amazon Location" />
                        </span>
                      )}
                    </li>
                    <li className="type-body-sm flex items-center gap-3 px-3 py-2.5">
                      <Icon name="people" size={16} className="shrink-0 text-text-2" />
                      <span>
                        <W w={people(atShelter.people)} />
                        <DataTag tag={atShelter.tag} source="Counted by the crew at the stop" />
                      </span>
                    </li>
                  </ul>
                  <p className="type-body-sm text-text-2">
                    <T
                      en="Picked up is not sheltered yet. Tap Dropped at shelter once they are inside. That takes one of the shelter's free beds."
                      hi="गाड़ी में बैठना अभी आश्रय नहीं है। अंदर पहुँचते ही आश्रय पहुँचाया दबाएँ। इससे आश्रय का एक खाली बिस्तर लगता है।"
                    />
                  </p>
                </div>
                {atShelter.awaitKey && (
                  <div className={DOCK} data-testid="crew-sheet">
                    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 lg:max-w-none">
                      {oops}
                      <DropDecisions
                        pending={
                          pending === "bed_given" || pending === "not_arrived" ? pending : null
                        }
                        dropped={{
                          disabled: busy,
                          onClick: () =>
                            void decide(atShelter.awaitKey!, "bed_given").then(
                              (ok) =>
                                ok &&
                                setToast({
                                  msg: {
                                    en: "Dropped at the shelter. Counted as sheltered.",
                                    hi: "आश्रय पहुँचाया। आश्रय में गिना गया।",
                                  },
                                  state: "sheltered",
                                }),
                            ),
                        }}
                        full={{
                          disabled: busy,
                          onClick: () => void decide(atShelter.awaitKey!, "not_arrived"),
                        }}
                      />
                    </div>
                  </div>
                )}
              </>
            ) : done === base.length ? (
              <Finished stops={base} />
            ) : (
              <>
                <NowHead
                  label={<T en="Run accepted" hi="रन स्वीकार" />}
                  title={<T en="Getting your next stop" hi="अगला स्टॉप आ रहा है" />}
                />
                <p className="type-body-sm flex items-center gap-2.5 p-4 text-text-2">
                  <Spinner />
                  <T
                    en="The next step shows here in a few seconds."
                    hi="अगला कदम कुछ सेकंड में यहाँ दिखेगा।"
                  />
                </p>
                {oops}
              </>
            )}
          </section>

          {/* The briefing sits beside the Now card on a desk, under it on a phone. */}
          <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            {data.briefing ? (
              <BriefingCard briefing={data.briefing} />
            ) : data.van.awaitKind === "accept" ? (
              <section className={`${PANEL} flex items-start gap-3 p-4`}>
                <Icon name="info" size={16} className="mt-[3px] shrink-0 text-text-2" />
                <p className="type-body-sm text-text-2">
                  <T
                    en="The Hindi briefing for this run appears here after you accept it."
                    hi="रन स्वीकार करने के बाद हिंदी ब्रीफ़िंग यहाँ आएगी।"
                  />
                </p>
              </section>
            ) : (
              <section
                className={`${PANEL} flex flex-col gap-3 p-4`}
                data-testid="briefing-loading"
              >
                <p className="type-body-sm flex items-center gap-2 text-text-2">
                  <Spinner />
                  <T en="Writing tonight's briefing." hi="आज रात की ब्रीफ़िंग लिखी जा रही है।" />
                </p>
                <div className={`${WELL} flex flex-col gap-2 p-3`}>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-11/12" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </section>
            )}
          </div>

          <RouteList stops={base} all={stops} />
        </div>
      </>
    );
  })();

  return (
    <>
      {demo && <DemoBanner />}
      <TopBar night={data?.night} role={<T fixed en="Crew" hi="क्रू" />} />
      <main
        className={`${SHELL} flex min-h-[calc(100dvh-56px)] flex-col gap-6 pt-6 ${docked ? "pb-6 max-lg:pb-[300px]" : "pb-6"}`}
      >
        {body}
      </main>
      <StaleNote show={Boolean(error && data)} />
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
      <MedicalHandoff status={medical} onClose={() => setMedical(null)} />
      <FieldToast
        message={toast ? <W w={toast.msg} /> : null}
        state={toast?.state ?? "waiting"}
        onDone={clearToast}
        className={docked ? "max-lg:bottom-[300px]" : ""}
      />
    </>
  );
}

// The head of the Now card: what this step is, and one status at the right.
function NowHead({
  label,
  title,
  status,
}: {
  label: ReactNode;
  title: ReactNode;
  status?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 border-b border-line p-4">
      <div className="min-w-0">
        <p className="type-label text-text-3">{label}</p>
        <h2 className="type-heading mt-1 text-balance">{title}</h2>
      </div>
      {status && <span className="shrink-0 rounded-full bg-waiting-tint px-3 py-1">{status}</span>}
    </header>
  );
}

// At a stop: the landmark note, the exact spot on a map and the photo.
function AtStop({ stop, of, dock }: { stop: Stop; of: number; dock: ReactNode }) {
  const { data: pin, error } = useSWR<{ pins: Pin[] }>(
    `/stops/${stop.van}/${stop.stop}/pin`,
    getAuthed,
    { refreshInterval: 0 },
  );
  const first = pin?.pins[0];
  return (
    <>
      <NowHead
        label={
          stop.revisit ? (
            <T en={`Revisit, stop ${stop.stop}`} hi={`दोबारा, स्टॉप ${stop.stop}`} />
          ) : (
            <T en={`Stop ${stop.stop} of ${of}`} hi={`${of} में से स्टॉप ${stop.stop}`} />
          )
        }
        title={
          <>
            <W w={people(stop.people)} />
            <DataTag tag={stop.tag} source="Counted from tonight's reports" />
          </>
        }
        status={
          stop.awaitDeadline && (
            <Countdown
              deadline={stop.awaitDeadline}
              label={{ en: "Escalates in", hi: "ऊपर भेजने में" }}
            />
          )
        }
      />
      <div className="flex flex-col gap-4 p-4">
        {error ? (
          <p className="type-body-sm flex items-start gap-2 text-text-2" role="alert">
            <Icon name="info" size={16} className="mt-[3px] shrink-0" />
            <T
              en={`The exact pin did not load. The rounded spot is ${stop.lat.toFixed(2)}, ${stop.lng.toFixed(2)}.`}
              hi={`सही पिन लोड नहीं हुआ। गोल की हुई जगह ${stop.lat.toFixed(2)}, ${stop.lng.toFixed(2)} है।`}
            />
          </p>
        ) : !pin ? (
          <>
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="aspect-[16/10] w-full rounded-tile" />
          </>
        ) : (
          <>
            <ul className="flex flex-col gap-3">
              {pin.pins.map((p) => (
                <li key={p.id} className="flex flex-col gap-1.5">
                  {p.note && (
                    <p
                      className="text-[19px] leading-[27px] font-[500]"
                      data-testid="landmark-note"
                    >
                      {p.note}
                    </p>
                  )}
                  <p className="type-body-sm flex flex-wrap items-center gap-2 text-text-2">
                    <a
                      href={`geo:${p.lat},${p.lng}`}
                      className="type-mono inline-flex h-9 items-center gap-1.5 rounded-control bg-surface-sunken px-2.5 text-brand shadow-[0_0_0_1px_var(--line)] hover:text-brand-hover"
                    >
                      <Icon name="pin" size={16} />
                      {p.lat.toFixed(5)}, {p.lng.toFixed(5)}
                    </a>
                    <W w={people(p.people)} />
                    <DataTag
                      tag={p.tag}
                      source="Reported on the public page tonight. Only your crew sees this pin."
                    />
                  </p>
                </li>
              ))}
            </ul>
            {first && (
              <div
                className={`grid gap-3 ${pin.pins.some((p) => p.photoUrl) ? "sm:grid-cols-2" : ""}`}
              >
                <figure>
                  <SpotMap lat={first.lat} lng={first.lng} />
                  <figcaption className="type-caption mt-1 text-text-2">
                    <T
                      en="The exact pin. Only your crew sees it."
                      hi="सटीक पिन। इसे सिर्फ़ आपकी क्रू देखती है।"
                    />
                  </figcaption>
                </figure>
                {pin.pins
                  .filter((p) => p.photoUrl)
                  .map((p) => (
                    <SpotPhoto key={p.id} url={p.photoUrl!} />
                  ))}
              </div>
            )}
          </>
        )}
        {stop.shelter && (
          <p className="type-body-sm flex items-center gap-2 text-text-2">
            <Icon name="shelter" size={16} className="shrink-0" />
            <T
              en={`Then to ${stop.shelter.name}, ${stop.shelter.driveMinutes} min`}
              hi={`फिर ${stop.shelter.name}, ${stop.shelter.driveMinutes} मिनट`}
            />
          </p>
        )}
      </div>
      {dock}
    </>
  );
}

// Every stop done: what happened at each one.
function Finished({ stops }: { stops: Stop[] }) {
  const n = (d: Display) =>
    stops.filter((s) => displayOf(s.state) === d).reduce((sum, s) => sum + s.people, 0);
  return (
    <>
      <NowHead
        label={<T en="Run finished" hi="रन पूरा हुआ" />}
        title={<T en="Every stop is done. Thank you." hi="हर स्टॉप पूरा हुआ। धन्यवाद।" />}
      />
      <dl className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
        {(
          [
            ["sheltered", { en: "Sheltered", hi: "आश्रय में" }],
            ["refused", { en: "Refused", hi: "मना किया" }],
            ["medical", { en: "Medical", hi: "मेडिकल" }],
            ["escalated", { en: "Escalated", hi: "ऊपर भेजे" }],
          ] as const
        ).map(([d, w]) => (
          <div key={d} className="flex flex-col-reverse gap-0.5 bg-surface px-4 py-3">
            <dt className="type-caption text-text-2">
              <W w={w} />
            </dt>
            <dd className="type-title tabular-nums">{n(d)}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

// Tonight's stops in driving order, each with where it goes and its state.
function RouteList({ stops, all }: { stops: Stop[]; all: Stop[] }) {
  return (
    <section className={`${PANEL} overflow-hidden lg:col-start-1`} aria-labelledby="route-head">
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 id="route-head" className="type-heading">
          <T en="Tonight's route" hi="आज रात का रास्ता" />
        </h2>
      </header>
      <ol className="divide-y divide-line">
        {stops.map((s) => {
          const d = displayOf(s.state);
          const now = s.awaitKind === "atstop" || s.awaitKind === "confirm";
          const revisit = all.find((r) => r.revisit && r.stop === s.stop);
          return (
            <li
              key={stopLabel(s)}
              className={`flex items-center gap-3 px-4 py-3 ${now ? "bg-brand-tint/50" : ""}`}
              data-testid="crew-stop"
              data-stop={stopLabel(s)}
              data-state={d}
            >
              <span
                aria-hidden="true"
                className={`type-label grid size-8 shrink-0 place-items-center rounded-tile tabular-nums shadow-[0_0_0_1px_var(--line)] ${
                  now
                    ? "bg-brand text-on-brand"
                    : ENDED.includes(d)
                      ? "bg-surface-sunken text-text-2"
                      : "bg-surface text-text"
                }`}
              >
                {s.stop}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="type-body-sm font-[500]">
                  <T en={`Stop ${s.stop}`} hi={`स्टॉप ${s.stop}`} />
                  <span className="font-[400] text-text-2">
                    {", "}
                    <W w={people(s.people)} />
                  </span>
                  <DataTag tag={s.tag} source="Counted from tonight's reports" />
                </span>
                <span className="type-caption truncate text-text-2">
                  {s.shelter ? (
                    <T en={`To ${s.shelter.name}`} hi={`आश्रय: ${s.shelter.name}`} />
                  ) : (
                    <T en="No shelter with beds" hi="बिस्तर वाला कोई आश्रय नहीं" />
                  )}
                  {revisit && (
                    <>
                      {", "}
                      <T en="revisit queued" hi="दोबारा जाना तय" />
                    </>
                  )}
                </span>
              </span>
              <span className="shrink-0">
                <StateLabel state={d} />
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

// The reporter's photo of the spot. Faces were covered before it was saved,
// and the link stops working after 15 minutes.
function SpotPhoto({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  const lang = useLang();
  if (failed) return null;
  return (
    <figure className="w-full" data-testid="spot-photo">
      <a href={url} target="_blank" rel="noreferrer" className="block">
        {/* A signed link from S3, so the image optimiser cannot fetch it. */}
        <img
          src={url}
          alt={
            lang === "hi" ? "सूचना देने वाले की भेजी जगह की फ़ोटो" : "The reporter's photo of the spot"
          }
          loading="lazy"
          onError={() => setFailed(true)}
          className="aspect-[16/10] w-full rounded-tile bg-surface-sunken object-cover shadow-[0_0_0_1px_var(--line)]"
        />
      </a>
      <figcaption className="type-caption mt-1 text-text-2">
        <T
          en="Photo of the spot. Faces were covered before it was saved."
          hi="जगह की फ़ोटो। सेव होने से पहले चेहरे ढक दिए गए।"
        />
      </figcaption>
    </figure>
  );
}
