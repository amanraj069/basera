"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { getJson, istTime, shortDate } from "@/lib/api";
import { displayOf, type Display } from "@/lib/night";
import type { Replay, ReplayStop, SavedReplay } from "@/lib/replay";
import type { Words } from "@/lib/lang";
import { ErrorState, Skeleton } from "../States";
import { PANEL, SceneEmpty } from "../field/Screen";
import { Arrow } from "../Arrow";
import { T, W } from "../T";
import { useLang } from "@/lib/lang";
import { StatRow } from "./DashPage";

// How many saved nights a history page reads.
const NIGHTS = 12;

const STATE: Record<Display, { w: Words; tone: string }> = {
  sheltered: { w: { en: "Bed confirmed", hi: "बिस्तर की पुष्टि" }, tone: "var(--sheltered)" },
  waiting: { w: { en: "Waiting", hi: "इंतज़ार" }, tone: "var(--waiting)" },
  escalated: { w: { en: "Escalated", hi: "ऊपर भेजा गया" }, tone: "var(--escalated)" },
  refused: { w: { en: "Said no", hi: "मना किया" }, tone: "var(--refused)" },
  medical: { w: { en: "Medical handoff", hi: "डॉक्टर को सौंपा" }, tone: "var(--escalated)" },
  revisit: { w: { en: "Revisit", hi: "दोबारा जाना" }, tone: "var(--waiting)" },
  not_started: { w: { en: "Not started", hi: "शुरू नहीं हुआ" }, tone: "var(--text-3)" },
};

const SEVERITY: Record<string, Words> = {
  mild: { en: "Mild night", hi: "हल्की ठंड" },
  cold: { en: "Cold night", hi: "ठंडी रात" },
  severe: { en: "Severe night", hi: "कड़ी ठंड" },
};

// Every saved night, newest first. Saved nights are public and hold rounded
// locations only, so every team can read them.
export function useNights() {
  const list = useSWR<{ replays: SavedReplay[] }>("/replays", getJson);
  const picked = list.data?.replays.slice(0, NIGHTS) ?? null;
  const all = useSWR<Replay[]>(
    picked ? ["nights", ...picked.map((r) => `${r.night}/${r.runId}`)] : null,
    () =>
      Promise.all(
        picked!.map((r) =>
          getJson<Replay>(`/replay/${r.night}?run=${encodeURIComponent(r.runId)}`),
        ),
      ),
  );
  return {
    nights: picked?.length === 0 ? [] : all.data,
    error: list.error ?? all.error,
    retry: () => {
      void list.mutate();
      void all.mutate();
    },
  };
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const people = (stops: ReplayStop[], d?: Display) =>
  sum(stops.filter((s) => !d || displayOf(s.state) === d).map((s) => s.people));

export type Lens =
  { kind: "officer" } | { kind: "crew"; van: number } | { kind: "caretaker"; code: string };

function mine(r: Replay, lens: Lens): ReplayStop[] {
  // A revisit is the same people again, so it is left out of the counts.
  const first = r.stops.filter((s) => !s.revisit);
  if (lens.kind === "crew") return first.filter((s) => s.van === lens.van);
  if (lens.kind === "caretaker") return first.filter((s) => s.shelter?.code === lens.code);
  return first;
}

const FIELD =
  "type-body-sm h-9 rounded-control bg-surface px-2.5 text-text shadow-[0_0_0_1px_var(--line-strong)] outline-none transition-shadow duration-150 focus-visible:shadow-[0_0_0_2px_var(--brand)]";

// The ways a stop can end, as filter choices.
const ENDS: Display[] = ["sheltered", "refused", "medical", "escalated"];
type Order = "new" | "old" | "people";

function Loading() {
  return (
    <div className="flex flex-col gap-4" data-testid="history-loading">
      <Skeleton className="h-[84px] w-full rounded-panel" />
      <Skeleton className="h-14 w-full rounded-panel" />
      <Skeleton className="h-[132px] w-full rounded-panel" />
      <Skeleton className="h-[132px] w-full rounded-panel" />
    </div>
  );
}

function NightCard({ r, stops, lens }: { r: Replay; stops: ReplayStop[]; lens: Lens }) {
  return (
    <li className={`${PANEL} overflow-hidden`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-5 py-3.5 max-sm:px-4">
        <h3 className="type-heading tabular-nums">{shortDate(r.night)}</h3>
        <span className="type-caption text-text-2">
          {r.severity && SEVERITY[r.severity] ? <W w={SEVERITY[r.severity]!} /> : null}
          {r.savedAt ? (
            <>
              {r.severity ? " · " : ""}
              <T en="saved at" hi="सहेजा गया" />{" "}
              <span className="tabular-nums">{istTime(r.savedAt)}</span>
            </>
          ) : null}
          <span className="sr-only"> {r.tag}</span>
        </span>
        <Link
          href={`/night?date=${r.night}&run=${encodeURIComponent(r.runId)}`}
          className="group type-label ml-auto inline-flex items-center gap-1.5 rounded-control text-brand hover:text-brand-hover"
        >
          <T en="Open replay" hi="रीप्ले खोलें" />
          <Arrow />
        </Link>
      </div>
      {stops.length === 0 ? (
        <p className="type-body-sm px-5 py-4 text-text-2 max-sm:px-4">
          {lens.kind === "crew" ? (
            <T en="Your van had no stop that night." hi="उस रात आपकी वैन का कोई स्टॉप नहीं था।" />
          ) : lens.kind === "caretaker" ? (
            <T
              en="No van was sent to your shelter that night."
              hi="उस रात आपके रैन बसेरे की ओर कोई वैन नहीं भेजी गई।"
            />
          ) : (
            <T en="No stops that night." hi="उस रात कोई स्टॉप नहीं था।" />
          )}
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {stops.map((s) => {
            const d = STATE[displayOf(s.state)];
            return (
              <li
                key={`${s.van}-${s.stop}`}
                className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-x-4 px-5 py-3 max-sm:grid-cols-[44px_minmax(0,1fr)_auto] max-sm:gap-x-3 max-sm:px-4"
              >
                <span className="type-mono text-text-3 tabular-nums">
                  {s.van}.{s.stop}
                </span>
                <span className="min-w-0">
                  <span className="type-label block truncate">
                    <T
                      en={
                        <>
                          <span className="tabular-nums">{s.people}</span>{" "}
                          {s.people === 1 ? "person" : "people"}
                        </>
                      }
                      hi={
                        <>
                          <span className="tabular-nums">{s.people}</span>{" "}
                          {s.people === 1 ? "व्यक्ति" : "लोग"}
                        </>
                      }
                    />
                    <span className="sr-only"> {s.tag}</span>
                  </span>
                  <span className="type-caption block truncate text-text-2">
                    {s.shelter ? (
                      <>
                        <T en="to" hi="गंतव्य" /> {s.shelter.name}
                      </>
                    ) : (
                      <T en="No shelter confirmed a bed" hi="किसी रैन बसेरे ने बिस्तर की पुष्टि नहीं की" />
                    )}
                  </span>
                </span>
                <span className="type-caption inline-flex items-center gap-2 whitespace-nowrap text-text">
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full"
                    style={{ background: d.tone }}
                  />
                  <W w={d.w} />
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

// Past nights, read through one team's eyes. Counts come from the saved
// stops, and only a caretaker's confirmation counts as sheltered.
export function History({ lens }: { lens: Lens }) {
  const { nights, error, retry } = useNights();
  const lang = useLang();
  const [end, setEnd] = useState<Display | "">("");
  const [severity, setSeverity] = useState("");
  const [order, setOrder] = useState<Order>("new");
  if (error && !nights)
    return (
      <ErrorState
        action={
          <button type="button" onClick={retry} className="type-label text-brand">
            <T en="Try again" hi="फिर कोशिश करें" />
          </button>
        }
      >
        <T en="Past nights could not be loaded." hi="पिछली रातें लोड नहीं हो सकीं।" />
      </ErrorState>
    );
  if (!nights) return <Loading />;
  if (nights.length === 0)
    return (
      <SceneEmpty
        fill
        scene="plan"
        title={<T en="No night is saved yet" hi="अभी कोई रात सहेजी नहीं गई" />}
        points={[
          <T key="a" en="A night runs from 22:00 to 04:00" hi="रात 22:00 से 04:00 तक चलती है" />,
          <T
            key="b"
            en="At 04:00 the morning view is saved"
            hi="04:00 बजे सुबह का हाल सहेजा जाता है"
          />,
          <T key="c" en="Every saved night is listed here" hi="हर सहेजी गई रात यहाँ दिखती है" />,
        ]}
      >
        <T
          en="Each night is saved when it closes. The first one shows up here."
          hi="हर रात बंद होने पर सहेजी जाती है। पहली रात यहाँ दिखेगी।"
        />
      </SceneEmpty>
    );

  const rows = nights.map((r) => ({ r, stops: mine(r, lens) }));
  const all = rows.flatMap((x) => x.stops);
  // The list below follows the filters. The totals above stay whole.
  const shown = rows
    .filter((x) => !severity || x.r.severity === severity)
    .map((x) => ({
      r: x.r,
      stops: end ? x.stops.filter((s) => displayOf(s.state) === end) : x.stops,
    }))
    .filter((x) => !end || x.stops.length > 0)
    .sort((a, b) =>
      order === "people"
        ? people(b.stops) - people(a.stops)
        : order === "old"
          ? (a.r.savedAt ?? a.r.night).localeCompare(b.r.savedAt ?? b.r.night)
          : (b.r.savedAt ?? b.r.night).localeCompare(a.r.savedAt ?? a.r.night),
    );
  const tag = nights.every((r) => r.tag === "SIMULATED") ? "SIMULATED" : "REAL";
  return (
    <div className="flex flex-col gap-4" data-testid="history">
      <StatRow
        stats={[
          {
            n: lens.kind === "officer" ? nights.length : rows.filter((x) => x.stops.length).length,
            label:
              lens.kind === "crew" ? (
                <T en="Nights on the road" hi="सड़क पर रातें" />
              ) : lens.kind === "caretaker" ? (
                <T en="Nights with arrivals sent" hi="जिन रातों में लोग भेजे गए" />
              ) : (
                <T en="Nights saved" hi="सहेजी गई रातें" />
              ),
            tag,
          },
          { n: all.length, label: <T en="Stops" hi="स्टॉप" />, tag },
          {
            n: people(all),
            label:
              lens.kind === "caretaker" ? (
                <T en="People sent here" hi="यहाँ भेजे गए लोग" />
              ) : (
                <T en="People found" hi="मिले लोग" />
              ),
            tag,
          },
          {
            n: people(all, "sheltered"),
            label: <T en="Beds confirmed by caretakers" hi="देखभालकर्ता द्वारा पुष्ट बिस्तर" />,
            tag,
            tone: "var(--sheltered)",
          },
          ...(lens.kind === "caretaker"
            ? []
            : [
                {
                  n: people(all, "refused"),
                  label: <T en="Said no" hi="मना किया" />,
                  tag,
                },
              ]),
        ]}
      />
      <div
        className={`${PANEL} flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5`}
        role="group"
        aria-label={lang === "hi" ? "छाँटें और क्रम बदलें" : "Filter and sort"}
      >
        <div className="flex flex-wrap gap-1 rounded-control bg-surface-sunken p-1">
          {(["", ...ENDS] as (Display | "")[]).map((d) => (
            <button
              key={d || "all"}
              type="button"
              aria-pressed={end === d}
              onClick={() => setEnd(d)}
              className="type-caption inline-flex h-7 items-center gap-1.5 rounded-[7px] px-2.5 text-text-2 transition-[background-color,color,box-shadow] duration-150 hover:text-text aria-pressed:bg-surface aria-pressed:text-text aria-pressed:shadow-[0_0_0_1px_var(--line),var(--sh-xs)]"
            >
              {d ? (
                <>
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full"
                    style={{ background: STATE[d].tone }}
                  />
                  <W w={STATE[d].w} />
                </>
              ) : (
                <T en="All stops" hi="सभी स्टॉप" />
              )}
            </button>
          ))}
        </div>
        <select
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
          aria-label={lang === "hi" ? "रात की ठंड" : "Night severity"}
          className={`${FIELD} ml-auto max-sm:ml-0 max-sm:flex-1`}
        >
          <option value="">{lang === "hi" ? "हर तरह की रात" : "Any severity"}</option>
          {Object.entries(SEVERITY).map(([k, w]) => (
            <option key={k} value={k}>
              {w[lang]}
            </option>
          ))}
        </select>
        <select
          value={order}
          onChange={(e) => setOrder(e.target.value as Order)}
          aria-label={lang === "hi" ? "क्रम" : "Sort"}
          className={`${FIELD} max-sm:flex-1`}
        >
          <option value="new">{lang === "hi" ? "नई रात पहले" : "Newest first"}</option>
          <option value="old">{lang === "hi" ? "पुरानी रात पहले" : "Oldest first"}</option>
          <option value="people">{lang === "hi" ? "ज़्यादा लोग पहले" : "Most people first"}</option>
        </select>
      </div>
      {shown.length === 0 ? (
        <p className={`${PANEL} type-body-sm px-5 py-8 text-center text-text-2`}>
          <T en="No night matches these filters." hi="इन फ़िल्टरों से कोई रात नहीं मिली।" />
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map(({ r, stops }) => (
            <NightCard key={`${r.night}/${r.runId}`} r={r} stops={stops} lens={lens} />
          ))}
        </ul>
      )}
    </div>
  );
}
