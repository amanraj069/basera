"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import useSWR from "swr";
import { getAuthed, postAuthed } from "@/lib/session";
import { displayOf, stopLabel, type CrewRun, type Display, type Stop } from "@/lib/night";
import type { Tag } from "@/lib/api";
import { SHELL } from "@/components/Page";
import { TopBar } from "@/components/TopBar";
import { RoleGate } from "@/components/RoleGate";
import { ColdCheckLine } from "@/components/ColdCheckLine";
import { StepTrail } from "@/components/StepTrail";
import { StateIcon, StateLabel } from "@/components/StateGlyph";
import { BigPrimary, CrewDecisions } from "@/components/DecisionButtons";
import { RefusalReasons } from "@/components/RefusalReasons";
import { MedicalHandoff, type MedicalStatus } from "@/components/MedicalHandoff";
import { DataTag } from "@/components/DataTag";
import { BriefingCard } from "@/components/BriefingCard";
import { Countdown } from "@/components/Countdown";
import { DemoBanner } from "@/components/DemoBanner";
import { ErrorState, Skeleton, StaleNote } from "@/components/States";
import { Spinner } from "@/components/Buttons";
import { Icon } from "@/components/icons/Icon";
import { Scene } from "@/components/field/Scenes";
import {
  FieldToast,
  ISLAND,
  PANEL,
  SceneEmpty,
  ScreenHead,
  ScreenHeadSkeleton,
  usePhone,
  WELL,
} from "@/components/field/Screen";
import { T, W } from "@/components/T";
import { useLang } from "@/lib/lang";

const SpotMap = dynamic(() => import("@/components/field/SpotMap"), { ssr: false });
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
  // A short lived link to the photo of the spot, faces already covered.
  photoUrl?: string | null;
}

type Pending = "accepted" | "picked_up" | "refused" | "medical";

// One pip per stop in the head. The list below carries the words.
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
  const van = data?.van;
  const current = data?.stops.find((s) => s.awaitKind === "atstop");
  const confirming = data?.stops.find((s) => s.awaitKind === "confirm");
  const severe = data?.run?.planSeverity === "severe";

  // What the crew can do right now. Decisions take the most room on a phone.
  let sheet: React.ReactNode = null;
  let tall = false;
  if (van?.awaitKind === "accept" && van.awaitKey) {
    sheet = (
      <>
        <div>
          <h2 className="type-heading">
            <T en="Start the run" hi="रन शुरू करें" />
          </h2>
          <p className="type-body-sm text-text-2">
            <T en="Accept to hear tonight's briefing." hi="स्वीकार करें और आज रात की ब्रीफ़िंग सुनें।" />
          </p>
        </div>
        <BigPrimary
          hi="रन स्वीकार करें"
          en="Accept run"
          disabled={busy}
          wait={pending === "accepted"}
          onClick={() => void decide(van.awaitKey!, "accepted")}
        />
      </>
    );
  } else if (current?.awaitKey) {
    tall = true;
    sheet = (
      <>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="type-heading shrink-0">
            <T
              en={
                <>
                  At stop <span className="tabular-nums">{current.stop}</span>
                </>
              }
              hi={
                <>
                  स्टॉप <span className="tabular-nums">{current.stop}</span> पर
                </>
              }
            />
          </h2>
          <p className="type-body-sm truncate text-text-2">
            {current.shelter ? (
              <T
                en={
                  <>
                    <span className="tabular-nums">{current.people}</span>{" "}
                    {current.people === 1 ? "person" : "people"}, to {current.shelter.name}
                  </>
                }
                hi={
                  <>
                    <span className="tabular-nums">{current.people}</span>{" "}
                    {current.people === 1 ? "व्यक्ति" : "लोग"}, आश्रय: {current.shelter.name}
                  </>
                }
              />
            ) : (
              <T en="No shelter with beds" hi="बिस्तर वाला कोई आश्रय नहीं" />
            )}
          </p>
        </div>
        <CrewDecisions
          pending={pending === "accepted" ? null : pending}
          pickedUp={{ disabled: busy, onClick: () => void decide(current.awaitKey!, "picked_up") }}
          refused={{ disabled: busy, onClick: () => setReasonsFor(current) }}
          doctor={{
            disabled: busy,
            onClick: () => {
              setMedical("saving");
              void decide(current.awaitKey!, "medical").then((ok) =>
                setMedical((m) => (m ? (ok ? "logged" : "failed") : m)),
              );
            },
          }}
        />
      </>
    );
  } else if (confirming) {
    sheet = (
      <div className="flex flex-col gap-1">
        <p className="flex items-start gap-2">
          <span className="mt-0.5">
            <StateIcon state="waiting" size={20} />
          </span>
          <span>
            <T
              en={`Waiting for ${confirming.shelter?.name ?? "the shelter"} to confirm the bed.`}
              hi={`${confirming.shelter?.name ?? "आश्रय"} से बिस्तर की पुष्टि का इंतज़ार।`}
            />
          </span>
        </p>
        {confirming.awaitDeadline && (
          <span className="pl-7">
            <Countdown
              deadline={confirming.awaitDeadline}
              label={{ en: "Reroutes in", hi: "आगे भेजने में" }}
            />
          </span>
        )}
      </div>
    );
  }

  const oops = err && (
    <div className="row-in">
      <ErrorState>
        <W w={err} />
      </ErrorState>
    </div>
  );

  // The dock sits in the right column on a wide screen and becomes a bottom
  // sheet on a phone. A failed tap shows inside it, next to the buttons.
  const dock = sheet && (
    <div
      className={`${ISLAND} max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 max-lg:rounded-t-sheet max-lg:rounded-b-none max-lg:pb-[max(0px,env(safe-area-inset-bottom))] max-sm:bottom-[calc(60px+env(safe-area-inset-bottom))] max-sm:pb-6`}
      data-testid="crew-sheet"
    >
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 p-4">
        {oops}
        {sheet}
      </div>
    </div>
  );

  const body = (() => {
    if (error && !data)
      return (
        <div className="mx-auto w-full max-w-[920px]">
          <ErrorState>
            <T
              en="Your run did not load. Basera tries again every 5 seconds."
              hi="आपका रन लोड नहीं हुआ। बसेरा हर 5 सेकंड में फिर कोशिश करता है।"
            />
          </ErrorState>
        </div>
      );
    if (!data)
      return (
        <div className="flex flex-col gap-6" data-testid="loading">
          <ScreenHeadSkeleton />
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="flex flex-col gap-3">
              <Skeleton className="h-[140px] w-full rounded-panel" />
              <Skeleton className="h-[140px] w-full rounded-panel" />
              <Skeleton className="h-[140px] w-full rounded-panel" />
            </div>
            <div className="flex flex-col gap-4 max-lg:order-first">
              <Skeleton className="h-[220px] w-full rounded-panel max-lg:h-[120px]" />
              <Skeleton className="h-[160px] w-full rounded-panel max-lg:hidden" />
            </div>
          </div>
        </div>
      );
    if (!data.van || data.stops.length === 0)
      return (
        <div className="flex w-full flex-1 flex-col gap-4">
          <SceneEmpty
            fill
            scene="plan"
            title={<T en="No run yet tonight" hi="आज रात अभी कोई रन नहीं" />}
            points={[
              <T
                key="a"
                en="The officer approves the night plan"
                hi="अफ़सर रात की योजना मंज़ूर करते हैं"
              />,
              <T
                key="b"
                en="You accept the run on this screen"
                hi="आप इसी स्क्रीन पर रन स्वीकार करते हैं"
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
          {dock || oops}
        </div>
      );
    const base = data.stops.filter((s) => !s.revisit).sort((a, b) => a.stop - b.stop);
    return (
      <>
        <ScreenHead
          scene="plan"
          role={<T en="Van crew" hi="वैन क्रू" />}
          title={
            <div className="mt-1 flex items-center gap-3">
              <h1 className="type-title text-balance" data-testid="van-title">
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
          }
          aside={
            <>
              <div className="flex gap-1" aria-hidden="true">
                {base.map((s) => (
                  <span
                    key={stopLabel(s)}
                    className={`h-1.5 w-8 rounded-full transition-colors duration-[240ms] ${PIP[displayOf(s.state)]}`}
                  />
                ))}
              </div>
              {/* The compact line may wrap here instead of being cut short. */}
              <div className="max-w-[440px] text-right [&_.truncate]:whitespace-normal">
                <ColdCheckLine check={data.coldCheck} compact />
              </div>
            </>
          }
        />
        <div className="lg:hidden">
          <ColdCheckLine check={data.coldCheck} />
        </div>
        {!dock && oops}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <ol className="flex min-w-0 flex-col gap-3">
            {base.map((s) => (
              <StopCard
                key={stopLabel(s)}
                stop={s}
                revisit={data.stops.find((r) => r.revisit && r.stop === s.stop)}
              />
            ))}
          </ol>
          {/* No transform or filter on this column, so the dock can pin to the
              bottom of a phone screen. */}
          <div className="flex min-w-0 flex-col gap-4 max-lg:order-first lg:sticky lg:top-20">
            {dock}
            {data.briefing ? (
              <BriefingCard briefing={data.briefing} />
            ) : data.van.awaitKind === "accept" ? (
              <section className={`${PANEL} flex items-center gap-4 p-4`}>
                <div className="h-[63px] w-[112px] shrink-0 overflow-hidden rounded-tile bg-brand-tint shadow-[0_0_0_1px_var(--line)]">
                  <Scene id="briefing" />
                </div>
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
        </div>
      </>
    );
  })();

  const room = !sheet ? "pb-6" : tall ? "pb-20 max-lg:pb-[260px]" : "pb-20 max-lg:pb-40";
  return (
    <>
      {demo && <DemoBanner />}
      <TopBar night={data?.night} role={<T fixed en="Crew" hi="क्रू" />} />
      <main className={`${SHELL} flex min-h-[calc(100dvh-56px)] flex-col gap-6 pt-6 ${room}`}>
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
        className={!sheet ? "" : tall ? "max-lg:bottom-[248px]" : "max-lg:bottom-[148px]"}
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
  const phone = usePhone();
  const d = displayOf(stop.state);
  const here = stop.awaitKind === "atstop";
  const ended = ENDED.includes(d);
  const shell = here
    ? "rounded-panel bg-surface shadow-[var(--highlight),0_0_0_1px_var(--brand),var(--sh-md)]"
    : ended
      ? "rounded-panel bg-panel shadow-[0_0_0_1px_var(--line)]"
      : PANEL;
  return (
    <li
      className={`${shell} overflow-hidden transition-shadow duration-[240ms] ease-basera`}
      data-testid="crew-stop"
      data-stop={stopLabel(stop)}
      data-state={d}
    >
      <div className="flex items-start gap-4 p-4 max-sm:gap-3">
        <span
          aria-hidden="true"
          className={`type-heading grid size-10 shrink-0 place-items-center rounded-tile tabular-nums shadow-[var(--highlight),0_0_0_1px_var(--line)] ${
            here ? "bg-brand text-on-brand" : "bg-brand-tint text-brand"
          }`}
        >
          {stop.stop}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <div className="flex items-center gap-2">
              <h2 className="type-heading">
                <T en="Stop" hi="स्टॉप" /> <span className="tabular-nums">{stop.stop}</span>
              </h2>
              {here && (
                <span className="type-caption rounded-full bg-brand-tint px-2 py-0.5 text-brand">
                  <T en="You are here" hi="आप यहाँ हैं" />
                </span>
              )}
            </div>
            <StateLabel state={d} />
          </div>
          {error ? (
            <p className="type-body-sm flex items-start gap-2 text-text-2" role="alert">
              <Icon name="info" size={16} className="mt-[3px]" />
              <span>
                <T
                  en={`The exact pin did not load. The rounded spot is ${stop.lat.toFixed(2)}, ${stop.lng.toFixed(2)}.`}
                  hi={`सही पिन लोड नहीं हुआ। गोल की हुई जगह ${stop.lat.toFixed(2)}, ${stop.lng.toFixed(2)} है।`}
                />
              </span>
            </p>
          ) : !pin ? (
            <Skeleton className="h-8 w-56 max-w-full" />
          ) : (
            pin.pins.map((p) => (
              <div key={p.id} className="flex flex-col gap-1">
                <p className="type-body-sm flex flex-wrap items-center gap-2">
                  <a
                    href={`geo:${p.lat},${p.lng}`}
                    className="type-mono inline-flex h-8 items-center gap-1.5 rounded-control bg-surface-sunken px-2.5 text-brand shadow-[0_0_0_1px_var(--line)] hover:text-brand-hover"
                  >
                    <Icon name="pin" size={16} />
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
                {p.note && (
                  <p className="type-body-sm text-text" data-testid="landmark-note">
                    {p.note}
                  </p>
                )}
                <SpotLook pin={p} />
              </div>
            ))
          )}
          <p className="type-body-sm flex items-center gap-1.5 text-text-2">
            <Icon name="shelter" size={16} />
            <span className="min-w-0">
              {stop.shelter ? (
                <>
                  <T en="To" hi="आश्रय:" /> {stop.shelter.name}{" "}
                  <span className="tabular-nums">{stop.shelter.driveMinutes}</span>{" "}
                  <T en="min" hi="मिनट" />
                </>
              ) : (
                <T en="No shelter with beds" hi="बिस्तर वाला कोई आश्रय नहीं" />
              )}
            </span>
          </p>
        </div>
      </div>
      <div
        className={`border-t border-line px-4 py-3 ${ended ? "bg-surface-sunken/50" : "bg-panel"}`}
      >
        <StepTrail stop={stop} revisit={revisit} vertical={phone} />
      </div>
    </li>
  );
}

// What the crew needs to find the place: the exact pin on a map, beside the
// reporter's photo when there is one. The map opens on a tap, so a run with
// many stops does not load many maps at once.
function SpotLook({ pin }: { pin: Pin }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-1.5 flex flex-col gap-2">
      <div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="type-label inline-flex h-9 items-center gap-1.5 rounded-control bg-surface px-3 text-text shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-xs)] transition-transform duration-150 active:scale-[0.97]"
        >
          <Icon name="map" size={16} />
          {open ? (
            <T en="Hide the map" hi="नक्शा छिपाएँ" />
          ) : (
            <T en="Show the exact spot on a map" hi="सटीक जगह नक्शे पर दिखाएँ" />
          )}
        </button>
      </div>
      {(open || pin.photoUrl) && (
        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          {pin.photoUrl && <SpotPhoto url={pin.photoUrl} />}
          {open && (
            <figure>
              <SpotMap lat={pin.lat} lng={pin.lng} />
              <figcaption className="type-caption mt-1 flex items-center gap-1.5 text-text-2">
                <Icon name="pin" size={16} />
                <T
                  en="The exact pin. Only your crew sees it."
                  hi="सटीक पिन। इसे सिर्फ़ आपकी क्रू देखती है।"
                />
              </figcaption>
            </figure>
          )}
        </div>
      )}
    </div>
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
      <figcaption className="type-caption mt-1 flex items-center gap-1.5 text-text-2">
        <Icon name="camera" size={16} />
        <T
          en="Photo of the spot. Faces were covered before it was saved."
          hi="जगह की फ़ोटो। सेव होने से पहले चेहरे ढक दिए गए।"
        />
      </figcaption>
    </figure>
  );
}
