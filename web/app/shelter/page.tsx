"use client";

import { useState, type ReactNode } from "react";
import useSWR from "swr";
import { istTime } from "@/lib/api";
import { getAuthed, postAuthed } from "@/lib/session";
import { stopLabel, type ShelterMe, type Stop } from "@/lib/night";
import { SHELL } from "@/components/Page";
import { TopBar } from "@/components/TopBar";
import { RoleGate } from "@/components/RoleGate";
import { FreeBedsEntry } from "@/components/FreeBedsEntry";
import { DataTag } from "@/components/DataTag";
import { DemoBanner } from "@/components/DemoBanner";
import { AskCard } from "@/components/blankets/AskCard";
import { ErrorState, Skeleton, StaleNote } from "@/components/States";
import { SecondaryButton, Spinner } from "@/components/Buttons";
import { Icon } from "@/components/icons/Icon";
import { FillBar, PANEL, SceneEmpty } from "@/components/field/Screen";
import { T, W } from "@/components/T";
import { useLang, type Words } from "@/lib/lang";

export default function ShelterPage() {
  return <RoleGate role="caretaker">{() => <Shelter />}</RoleGate>;
}

const people = (n: number): Words => ({
  en: `${n} ${n === 1 ? "person" : "people"}`,
  hi: `${n} ${n === 1 ? "व्यक्ति" : "लोग"}`,
});
const timeOf = (s: Stop, ...steps: string[]) =>
  s.history?.find((h) => steps.includes(h.step))?.at ?? null;

const stepper =
  "grid size-11 shrink-0 place-items-center rounded-control bg-surface shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-xs)] transition-[transform,background-color] duration-150 hover:bg-panel active:scale-[0.96] disabled:opacity-60";

function Shelter() {
  const { data, error, mutate } = useSWR<ShelterMe>("/shelter/me", getAuthed, {
    refreshInterval: 5000,
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<Words | null>(null);

  async function saveBeds(n: number) {
    setBusy(true);
    setErr(null);
    try {
      await postAuthed("/shelter/beds", { freeBeds: n });
      await mutate();
      return true;
    } catch {
      setErr({
        en: "That did not go through. The screen updates in 5 seconds, then try again.",
        hi: "यह नहीं हुआ। स्क्रीन 5 सेकंड में अपडेट होगी, फिर कोशिश करें।",
      });
      return false;
    } finally {
      setBusy(false);
    }
  }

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
            en="Your shelter did not load. Basera tries again every 5 seconds."
            hi="आपका आश्रय लोड नहीं हुआ। बसेरा हर 5 सेकंड में फिर कोशिश करता है।"
          />
        </ErrorState>
      );
    if (!data)
      return (
        <div className="flex flex-col gap-6" data-testid="loading">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-7 w-64" />
          </div>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
            <Skeleton className="h-[300px] w-full rounded-panel" />
            <Skeleton className="h-[240px] w-full rounded-panel" />
          </div>
        </div>
      );
    if (!data.shelter)
      return (
        <SceneEmpty
          fill
          scene="bed"
          title={<T en="No shelter on this account" hi="इस खाते पर कोई आश्रय नहीं" />}
        >
          <T
            en="This account does not look after a shelter yet."
            hi="यह खाता अभी किसी आश्रय की देखभाल नहीं करता।"
          />
        </SceneEmpty>
      );

    const shelter = data.shelter;
    const beds = data.beds;
    const live = beds?.tag === "LIVE";
    const coming = data.arrivals.filter((a) => a.state === "picked_up");
    const arrived = data.arrivals.filter((a) => a.state === "sheltered");
    const head = (
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <p className="type-label text-text-3">
            <T en="Caretaker" hi="देखभालकर्ता" />
          </p>
          <h1 className="type-title mt-1 text-balance" data-testid="shelter-name">
            {shelter.name}
          </h1>
        </div>
        <p className="type-body-sm flex flex-wrap items-center gap-x-3 gap-y-1 text-text-2">
          {shelter.zone && <span className="type-label">{shelter.zone}</span>}
          {shelter.capacity !== null && (
            <span>
              <T en="Capacity" hi="क्षमता" />{" "}
              <span className="text-text tabular-nums">{shelter.capacity}</span>
              <DataTag
                tag="REAL"
                source="Sanctioned capacity on the Delhi shelter board public pages"
              />
            </span>
          )}
        </p>
      </header>
    );
    if (!live)
      return (
        <>
          {head}
          {oops}
          <FreeBedsEntry
            key={`${beds?.freeBeds ?? "none"}-${beds?.tag ?? "none"}`}
            start={beds?.freeBeds ?? 0}
            startTag={beds?.tag ?? "ESTIMATE"}
            capacity={shelter.capacity}
            busy={busy}
            onSave={(n) => void saveBeds(n)}
          />
        </>
      );

    return (
      <>
        {head}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-6">
            <BedsCard
              key={`${beds?.freeBeds}-${beds?.setAt}`}
              free={beds?.freeBeds ?? 0}
              capacity={shelter.capacity}
              setAt={beds?.setAt ?? null}
              busy={busy}
              oops={oops}
              onSave={saveBeds}
            />
            <ArrivalList
              title={<T en="On the way" hi="रास्ते में" />}
              count={coming.length}
              empty={
                <T
                  en="Nobody is on the way yet. When a van picks someone up for this shelter, they show here."
                  hi="अभी कोई रास्ते में नहीं है। जब कोई वैन इस आश्रय के लिए किसी को बैठाएगी, तो वे यहाँ दिखेंगे।"
                />
              }
            >
              {coming.map((a) => {
                const at = timeOf(a, "picked up");
                return (
                  <ArrivalRow
                    key={stopLabel(a)}
                    stop={a}
                    testid="arrival"
                    tone="waiting"
                    line={
                      <T
                        en={`Picked up${at ? ` at ${istTime(at)}` : ""}, about ${a.shelter?.driveMinutes ?? "?"} min away`}
                        hi={`${at ? `${istTime(at)} पर ` : ""}गाड़ी में बैठे, लगभग ${a.shelter?.driveMinutes ?? "?"} मिनट दूर`}
                      />
                    }
                  />
                );
              })}
            </ArrivalList>
            <ArrivalList
              title={<T en="Arrived tonight" hi="आज रात पहुँचे" />}
              count={arrived.length}
              empty={
                <T
                  en="Nobody has been dropped here yet tonight."
                  hi="आज रात अभी यहाँ कोई नहीं पहुँचाया गया।"
                />
              }
            >
              {arrived.map((a) => {
                const at = timeOf(a, "dropped at shelter", "bed given");
                return (
                  <ArrivalRow
                    key={stopLabel(a)}
                    stop={a}
                    testid="arrived"
                    tone="sheltered"
                    line={
                      <T
                        en={`Dropped here by the crew${at ? ` at ${istTime(at)}` : ""}`}
                        hi={`क्रू ने${at ? ` ${istTime(at)} पर` : ""} यहाँ पहुँचाया`}
                      />
                    }
                  />
                );
              })}
            </ArrivalList>
          </div>
          <div className={`${PANEL} overflow-hidden lg:sticky lg:top-20 [&>section]:border-t-0`}>
            <AskCard />
          </div>
        </div>
      </>
    );
  })();

  const demo = data?.arrivals.some((a) => a.tag === "SIMULATED");
  return (
    <>
      {demo && <DemoBanner />}
      <TopBar night={data?.night} role={<T fixed en="Caretaker" hi="देखभालकर्ता" />} />
      <main className={`${SHELL} flex min-h-[calc(100dvh-56px)] flex-col gap-6 pt-6 pb-6`}>
        {body}
      </main>
      <StaleNote show={Boolean(error && data)} />
    </>
  );
}

// Tonight's free beds, and a small stepper to correct the count. Each drop
// by a crew takes one bed on its own.
function BedsCard({
  free,
  capacity,
  setAt,
  busy,
  oops,
  onSave,
}: {
  free: number;
  capacity: number | null;
  setAt: string | null;
  busy: boolean;
  oops: ReactNode;
  onSave: (n: number) => Promise<boolean>;
}) {
  const lang = useLang();
  const [n, setN] = useState(free);
  const [open, setOpen] = useState(false);
  const max = capacity ?? 2000;
  const changed = n !== free;
  return (
    <section className={`${PANEL} flex flex-col overflow-hidden`} aria-labelledby="beds-label">
      <div className="flex flex-col gap-3 p-5 max-sm:p-4">
        <h2 id="beds-label" className="type-label text-text-2">
          <T en="Tonight's free beds" hi="आज रात के खाली बिस्तर" />
        </h2>
        <p className="flex items-baseline gap-2">
          <span className="num-hero" data-testid="shelter-free-beds">
            {free}
          </span>
          {capacity !== null && (
            <span className="type-body-sm text-text-2">
              <T en={`of ${capacity}`} hi={`${capacity} में से`} />
            </span>
          )}
          <DataTag
            tag="LIVE"
            source={{
              en: `Set at this shelter at ${setAt ? istTime(setAt) : ""} IST, one less for each person a crew drops here`,
              hi: `इस आश्रय पर ${setAt ? istTime(setAt) : ""} IST पर दर्ज, क्रू जिसे यहाँ पहुँचाए उस पर एक कम`,
            }}
          />
        </p>
        {capacity !== null && <FillBar value={free} of={capacity} tone="bg-sheltered" />}
        <p className="type-caption text-text-3">
          {setAt && (
            <>
              <T en={`Set at ${istTime(setAt)}. `} hi={`${istTime(setAt)} पर दर्ज। `} />
            </>
          )}
          <T
            en="Each person a crew drops here takes one bed."
            hi="क्रू जिसे यहाँ पहुँचाती है, वह एक बिस्तर लेता है।"
          />
        </p>
      </div>
      <div className="flex flex-col gap-3 border-t border-line bg-panel p-4">
        {oops}
        {!open ? (
          <SecondaryButton type="button" className="self-start" onClick={() => setOpen(true)}>
            <Icon name="edit" size={16} />
            <T en="Correct the count" hi="संख्या ठीक करें" />
          </SecondaryButton>
        ) : (
          // The count on the left, its two choices on the right edge.
          <div className="row-in flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={lang === "hi" ? "एक बिस्तर कम" : "One bed fewer"}
                onClick={() => setN((v) => Math.max(0, v - 1))}
                disabled={n <= 0 || busy}
                className={stepper}
              >
                <Icon name="minus" size={20} />
              </button>
              <label className="sr-only" htmlFor="fix-beds">
                <T en="Free beds now" hi="अभी खाली बिस्तर" />
              </label>
              <input
                id="fix-beds"
                inputMode="numeric"
                value={n}
                onChange={(e) => {
                  const v = Number(e.target.value.replace(/\D/g, ""));
                  setN(Math.min(max, Number.isFinite(v) ? v : 0));
                }}
                className="type-title h-11 w-20 rounded-control border border-line-strong bg-surface text-center tabular-nums"
              />
              <button
                type="button"
                aria-label={lang === "hi" ? "एक बिस्तर ज़्यादा" : "One bed more"}
                onClick={() => setN((v) => Math.min(max, v + 1))}
                disabled={n >= max || busy}
                className={stepper}
              >
                <Icon name="plus" size={20} />
              </button>
            </div>
            <div className="flex gap-2 max-sm:w-full">
              <SecondaryButton
                type="button"
                className="h-11 max-sm:flex-1"
                onClick={() => {
                  setN(free);
                  setOpen(false);
                }}
              >
                <T en="Cancel" hi="रद्द करें" />
              </SecondaryButton>
              <button
                type="button"
                disabled={!changed || busy}
                onClick={() => void onSave(n).then((ok) => ok && setOpen(false))}
                className="type-button inline-flex h-11 items-center justify-center gap-2 rounded-control bg-primary px-4 text-on-primary shadow-[var(--highlight),var(--sh-xs)] transition-colors hover:bg-primary-hover disabled:opacity-60 max-sm:flex-1"
              >
                {busy && <Spinner />}
                <T en="Save" hi="सहेजें" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function ArrivalList({
  title,
  count,
  empty,
  children,
}: {
  title: ReactNode;
  count: number;
  empty: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={`${PANEL} overflow-hidden`}>
      <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 max-sm:px-4">
        <h2 className="type-heading">{title}</h2>
        <span className="type-label rounded-full bg-surface-sunken px-2.5 py-0.5 text-text-2 tabular-nums shadow-[0_0_0_1px_var(--line)]">
          {count}
        </span>
      </header>
      {count === 0 ? (
        <p className="type-body-sm px-5 py-4 text-text-2 max-sm:px-4">{empty}</p>
      ) : (
        <ul className="divide-y divide-line">{children}</ul>
      )}
    </section>
  );
}

function ArrivalRow({
  stop,
  line,
  tone,
  testid,
}: {
  stop: Stop;
  line: ReactNode;
  tone: "waiting" | "sheltered";
  testid: string;
}) {
  return (
    <li
      className="row-in flex items-center gap-3 px-5 py-3 max-sm:px-4"
      data-testid={testid}
      data-state={stop.state}
    >
      <span
        aria-hidden="true"
        className={`grid size-9 shrink-0 place-items-center rounded-tile ${
          tone === "sheltered" ? "bg-sheltered-tint text-sheltered" : "bg-waiting-tint text-waiting"
        }`}
      >
        <Icon name={tone === "sheltered" ? "bed" : "van"} size={20} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="type-body-sm font-[500]">
          <T
            en={`${people(stop.people).en} from Van ${stop.van}`}
            hi={`वैन ${stop.van} से ${people(stop.people).hi}`}
          />
          <DataTag tag={stop.tag} source="Counted by the crew at the stop" />
        </span>
        <span className="type-caption text-text-2">{line}</span>
      </span>
    </li>
  );
}
