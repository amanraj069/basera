"use client";

import { useState } from "react";
import useSWR from "swr";
import { istTime } from "@/lib/api";
import { getAuthed, postAuthed } from "@/lib/session";
import { stopLabel, type ShelterMe } from "@/lib/night";
import { SHELL } from "@/components/Page";
import { TopBar } from "@/components/TopBar";
import { RoleGate } from "@/components/RoleGate";
import { FreeBedsEntry } from "@/components/FreeBedsEntry";
import { CaretakerDecisions } from "@/components/DecisionButtons";
import { Countdown } from "@/components/Countdown";
import { DataTag } from "@/components/DataTag";
import { StateLabel } from "@/components/StateGlyph";
import { DemoBanner } from "@/components/DemoBanner";
import { EmptyState, ErrorState, Skeleton } from "@/components/States";
import { T, W } from "@/components/T";
import type { Words } from "@/lib/lang";

export default function ShelterPage() {
  return <RoleGate role="caretaker">{() => <Shelter />}</RoleGate>;
}

function Shelter() {
  const { data, error, mutate } = useSWR<ShelterMe>("/shelter/me", getAuthed, {
    refreshInterval: 5000,
  });
  const [busy, setBusy] = useState(false);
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
    }
  }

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
        <div className="flex flex-col gap-4" data-testid="loading">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-[72px] w-40" />
          <Skeleton className="h-[72px] w-full" />
        </div>
      );
    if (!data.shelter)
      return (
        <EmptyState>
          <T
            en="This account does not look after a shelter yet."
            hi="यह खाता अभी किसी आश्रय की देखभाल नहीं करता।"
          />
        </EmptyState>
      );

    const beds = data.beds;
    const live = beds?.tag === "LIVE";
    const waiting = data.arrivals.filter((a) => a.awaitKind === "confirm");
    const given = data.arrivals.filter((a) => a.state === "sheltered");
    return (
      <>
        <h1 className="type-title" data-testid="shelter-name">
          {data.shelter.name}
        </h1>
        {!live ? (
          <FreeBedsEntry
            key={`${beds?.freeBeds ?? "none"}-${beds?.tag ?? "none"}`}
            start={beds?.freeBeds ?? 0}
            startTag={beds?.tag ?? "ESTIMATE"}
            capacity={data.shelter.capacity}
            busy={busy}
            onSave={(n) => void run(() => postAuthed("/shelter/beds", { freeBeds: n }))}
          />
        ) : (
          <div className="grid grid-cols-[minmax(0,340px)_minmax(0,1fr)] items-start gap-8 max-lg:grid-cols-1">
            <div className="flex flex-col gap-6 lg:sticky lg:top-24">
              <section className="flex flex-col gap-1" aria-labelledby="beds-label">
                <h2 id="beds-label" className="type-heading">
                  <T en="Tonight's free beds" hi="आज रात के खाली बिस्तर" />
                </h2>
                <p className="flex items-center gap-3">
                  <span className="num-lg" data-testid="shelter-free-beds">
                    {beds?.freeBeds}
                  </span>
                  <DataTag
                    tag="LIVE"
                    source={{
                      en: `Set at this shelter at ${beds?.setAt ? istTime(beds.setAt) : ""} IST, one less for each bed given`,
                      hi: `इस आश्रय पर ${beds?.setAt ? istTime(beds.setAt) : ""} IST पर दर्ज, हर दिए गए बिस्तर पर एक कम`,
                    }}
                  />
                </p>
              </section>
              {given.length > 0 && (
                <section className="flex flex-col gap-2">
                  <h2 className="type-label text-text-2">
                    <T en="Beds given tonight" hi="आज रात दिए गए बिस्तर" />
                  </h2>
                  <ul>
                    {given.map((g) => (
                      <li
                        key={stopLabel(g)}
                        className="flex items-center justify-between border-b border-line py-2 last:border-b-0"
                      >
                        <StateLabel state="sheltered" />
                        <span className="type-body-sm text-text-2">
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
            </div>
            <div className="flex min-w-0 flex-col gap-4">
              {waiting.length === 0 ? (
                <EmptyState>
                  <T
                    en="Nobody is on the way yet. When a van picks someone up for this shelter, they show here with a countdown."
                    hi="अभी कोई रास्ते में नहीं है। जब कोई वैन इस आश्रय के लिए किसी को बैठाएगी, तो वे यहाँ उल्टी गिनती के साथ दिखेंगे।"
                  />
                </EmptyState>
              ) : (
                waiting.map((a) => (
                  <section
                    key={stopLabel(a)}
                    className="flex flex-col gap-4 card p-5"
                    data-testid="arrival"
                  >
                    <p className="type-heading flex flex-wrap items-center gap-2">
                      <span>
                        <T
                          en={
                            <>
                              On the way: <span className="tabular-nums">{a.people}</span>{" "}
                              {a.people === 1 ? "person" : "people"} in Van {a.van}
                            </>
                          }
                          hi={
                            <>
                              रास्ते में: वैन {a.van} में <span className="tabular-nums">{a.people}</span>{" "}
                              {a.people === 1 ? "व्यक्ति" : "लोग"}
                            </>
                          }
                        />
                      </span>
                      <DataTag tag={a.tag} source="Counted by the crew at the stop" />
                    </p>
                    {a.awaitDeadline && (
                      <Countdown
                        deadline={a.awaitDeadline}
                        label={{ en: "Reroutes in", hi: "आगे भेजने में" }}
                      />
                    )}
                    <CaretakerDecisions
                      bedGiven={{
                        disabled: busy,
                        onClick: () =>
                          void run(() =>
                            postAuthed("/decisions", { key: a.awaitKey, outcome: "bed_given" }),
                          ),
                      }}
                      notArrived={{
                        disabled: busy,
                        onClick: () =>
                          void run(() =>
                            postAuthed("/decisions", { key: a.awaitKey, outcome: "not_arrived" }),
                          ),
                      }}
                    />
                  </section>
                ))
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
      <main className={`${SHELL} flex flex-col gap-6 pt-10 pb-20`}>
        {body}
        {err && (
          <ErrorState>
            <W w={err} />
          </ErrorState>
        )}
      </main>
    </>
  );
}
