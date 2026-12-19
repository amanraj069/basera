"use client";

import { useState } from "react";
import useSWR from "swr";
import { istTime } from "@/lib/api";
import { getAuthed, postAuthed } from "@/lib/session";
import { stopLabel, wordsOf, type ShelterMe } from "@/lib/night";
import { SHELL } from "@/components/Page";
import { TopBar } from "@/components/TopBar";
import { RoleGate } from "@/components/RoleGate";
import { FreeBedsEntry } from "@/components/FreeBedsEntry";
import { CaretakerDecisions } from "@/components/DecisionButtons";
import { DataTag } from "@/components/DataTag";
import { DemoBanner } from "@/components/DemoBanner";
import { AskCard } from "@/components/blankets/AskCard";
import { ErrorState, Skeleton, StaleNote } from "@/components/States";
import {
  BigCountdown,
  FillBar,
  PANEL,
  SceneEmpty,
  ScreenHead,
  ScreenHeadSkeleton,
  SnowMark,
} from "@/components/field/Screen";
import { T, W } from "@/components/T";
import type { Words } from "@/lib/lang";

export default function ShelterPage() {
  return <RoleGate role="caretaker">{() => <Shelter />}</RoleGate>;
}

type Outcome = "bed_given" | "not_arrived";

function Shelter() {
  const { data, error, mutate } = useSWR<ShelterMe>("/shelter/me", getAuthed, {
    refreshInterval: 5000,
  });
  const [busy, setBusy] = useState(false);
  // Which button on which arrival is waiting for its answer.
  const [pending, setPending] = useState<{ key: string; outcome: Outcome } | null>(null);
  const [err, setErr] = useState<Words | null>(null);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setErr(null);
    try {
      await fn();
      await mutate();
    } catch {
      setErr({
        en: "That did not go through. The screen updates in 5 seconds, then try again.",
        hi: "यह नहीं हुआ। स्क्रीन 5 सेकंड में अपडेट होगी, फिर कोशिश करें।",
      });
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  // A failed tap shows right above the thing that was tapped.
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
        <div className="mx-auto w-full max-w-[920px]">
          <ErrorState>
            <T
              en="Your shelter did not load. Basera tries again every 5 seconds."
              hi="आपका आश्रय लोड नहीं हुआ। बसेरा हर 5 सेकंड में फिर कोशिश करता है।"
            />
          </ErrorState>
        </div>
      );
    if (!data)
      return (
        <div className="flex flex-col gap-6" data-testid="loading">
          <ScreenHeadSkeleton />
          <Skeleton className="h-[300px] w-full rounded-panel" />
        </div>
      );
    if (!data.shelter)
      return (
        <div className="flex w-full flex-1 flex-col">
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
        </div>
      );

    const shelter = data.shelter;
    const beds = data.beds;
    const live = beds?.tag === "LIVE";
    const free = beds?.freeBeds ?? null;
    const waiting = data.arrivals.filter((a) => a.awaitKind === "confirm");
    const given = data.arrivals.filter((a) => a.state === "sheltered");
    const capacity = shelter.capacity !== null && (
      <>
        <T en="Capacity" hi="क्षमता" />{" "}
        <span className="text-text tabular-nums">{shelter.capacity}</span>
        <DataTag
          tag="REAL"
          align="end"
          source="Sanctioned capacity on the Delhi shelter board public pages"
        />
      </>
    );
    return (
      <>
        <ScreenHead
          scene="bed"
          role={<T en="Caretaker" hi="देखभालकर्ता" />}
          title={
            <h1 className="type-title mt-1 text-balance" data-testid="shelter-name">
              {shelter.name}
            </h1>
          }
          aside={
            (shelter.zone || capacity) && (
              <>
                {shelter.zone && <p className="type-label text-text-2">{shelter.zone}</p>}
                {capacity && <p className="type-body-sm text-text-2">{capacity}</p>}
              </>
            )
          }
        />
        {/* On a phone the zone and capacity drop under the head. */}
        {(shelter.zone || capacity) && (
          <p className="type-body-sm flex flex-wrap items-center gap-x-3 gap-y-1 text-text-2 lg:hidden">
            {shelter.zone && <span className="type-label">{shelter.zone}</span>}
            {capacity && <span>{capacity}</span>}
          </p>
        )}
        {!live ? (
          <>
            {oops}
            <FreeBedsEntry
              key={`${beds?.freeBeds ?? "none"}-${beds?.tag ?? "none"}`}
              start={beds?.freeBeds ?? 0}
              startTag={beds?.tag ?? "ESTIMATE"}
              capacity={shelter.capacity}
              busy={busy}
              onSave={(n) => void run(() => postAuthed("/shelter/beds", { freeBeds: n }))}
            />
          </>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
            <div className={`${PANEL} flex flex-col lg:sticky lg:top-20`}>
              <section className="flex flex-col gap-3 p-5" aria-labelledby="beds-label">
                <h2 id="beds-label" className="type-label text-text-2">
                  <T en="Tonight's free beds" hi="आज रात के खाली बिस्तर" />
                </h2>
                <p className="flex items-baseline gap-2">
                  <span className="num-hero" data-testid="shelter-free-beds">
                    {beds?.freeBeds}
                  </span>
                  {shelter.capacity !== null && (
                    <span className="type-body-sm text-text-2">
                      <T
                        en={
                          <>
                            of <span className="tabular-nums">{shelter.capacity}</span>
                          </>
                        }
                        hi={
                          <>
                            <span className="tabular-nums">{shelter.capacity}</span> में से
                          </>
                        }
                      />
                    </span>
                  )}
                  <DataTag
                    tag="LIVE"
                    source={{
                      en: `Set at this shelter at ${beds?.setAt ? istTime(beds.setAt) : ""} IST, one less for each bed given`,
                      hi: `इस आश्रय पर ${beds?.setAt ? istTime(beds.setAt) : ""} IST पर दर्ज, हर दिए गए बिस्तर पर एक कम`,
                    }}
                  />
                </p>
                {shelter.capacity !== null && free !== null && (
                  <FillBar value={free} of={shelter.capacity} tone="bg-sheltered" />
                )}
                {beds?.setAt && (
                  <p className="type-caption text-text-3">
                    <T
                      en={
                        <>
                          Set at <span className="tabular-nums">{istTime(beds.setAt)}</span>
                        </>
                      }
                      hi={
                        <>
                          <span className="tabular-nums">{istTime(beds.setAt)}</span> पर दर्ज
                        </>
                      }
                    />
                  </p>
                )}
              </section>
              {given.length > 0 && (
                <section className="border-t border-line p-5">
                  <h2 className="type-label text-text-2">
                    <T en="Beds given tonight" hi="आज रात दिए गए बिस्तर" />
                  </h2>
                  <ul className="mt-3 flex flex-col gap-3">
                    {given.map((g) => (
                      <li key={stopLabel(g)} className="row-in flex items-center gap-3">
                        <SnowMark tone="sheltered" />
                        <span className="type-body-sm font-[500]" data-state="sheltered">
                          <W w={wordsOf("sheltered")} />
                        </span>
                        <span className="type-body-sm ml-auto text-text-2">
                          <T
                            en={
                              <>
                                Van {g.van}, <span className="tabular-nums">{g.people}</span>{" "}
                                {g.people === 1 ? "person" : "people"}
                              </>
                            }
                            hi={
                              <>
                                वैन {g.van}, <span className="tabular-nums">{g.people}</span>{" "}
                                {g.people === 1 ? "व्यक्ति" : "लोग"}
                              </>
                            }
                          />{" "}
                          <DataTag
                            tag={g.tag}
                            align="end"
                            source="Confirmed at this shelter tonight"
                          />
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <AskCard />
            </div>
            <div className="flex min-w-0 flex-col gap-4">
              {oops}
              {waiting.length === 0 ? (
                <SceneEmpty
                  scene="arrival"
                  title={<T en="Nobody is on the way yet" hi="अभी कोई रास्ते में नहीं है" />}
                >
                  <T
                    en="When a van picks someone up for this shelter, they show here with a countdown."
                    hi="जब कोई वैन इस आश्रय के लिए किसी को बैठाएगी, तो वे यहाँ उल्टी गिनती के साथ दिखेंगे।"
                  />
                </SceneEmpty>
              ) : (
                waiting.map((a) => {
                  const decide = (outcome: Outcome) => {
                    if (a.awaitKey) setPending({ key: a.awaitKey, outcome });
                    void run(() => postAuthed("/decisions", { key: a.awaitKey, outcome }));
                  };
                  return (
                    <section
                      key={stopLabel(a)}
                      className={`${PANEL} row-in flex flex-col gap-4 p-5 max-sm:p-4`}
                      data-testid="arrival"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="type-label text-text-3">
                            <T en="On the way" hi="रास्ते में" />
                          </p>
                          <p className="type-title mt-1 flex flex-wrap items-center gap-2 text-balance">
                            <span>
                              <T
                                en={
                                  <>
                                    <span className="tabular-nums">{a.people}</span>{" "}
                                    {a.people === 1 ? "person" : "people"} in Van {a.van}
                                  </>
                                }
                                hi={
                                  <>
                                    वैन {a.van} में <span className="tabular-nums">{a.people}</span>{" "}
                                    {a.people === 1 ? "व्यक्ति" : "लोग"}
                                  </>
                                }
                              />
                            </span>
                            <DataTag tag={a.tag} source="Counted by the crew at the stop" />
                          </p>
                        </div>
                        {a.awaitDeadline && (
                          <div className="shrink-0 rounded-control bg-surface-sunken px-3 py-2 shadow-[0_0_0_1px_var(--line)]">
                            <BigCountdown
                              deadline={a.awaitDeadline}
                              label={{ en: "Reroutes in", hi: "आगे भेजने में" }}
                            />
                          </div>
                        )}
                      </div>
                      <CaretakerDecisions
                        pending={pending && pending.key === a.awaitKey ? pending.outcome : null}
                        bedGiven={{ disabled: busy, onClick: () => decide("bed_given") }}
                        notArrived={{ disabled: busy, onClick: () => decide("not_arrived") }}
                      />
                    </section>
                  );
                })
              )}
            </div>
          </div>
        )}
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
