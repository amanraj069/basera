"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import type { OfficerNight } from "@/lib/night";
import { getAuthed } from "@/lib/session";
import { ErrorState, Skeleton } from "../States";
import { PANEL, SceneEmpty } from "../field/Screen";
import { T } from "../T";
import { useLang } from "@/lib/lang";
import { StatRow } from "./DashPage";

const FIELD =
  "type-body-sm h-10 rounded-control bg-surface px-3 text-text shadow-[0_0_0_1px_var(--line-strong)] outline-none transition-shadow duration-150 placeholder:text-text-3 focus-visible:shadow-[0_0_0_2px_var(--brand)]";

// Every shelter the harvest saved, with the free beds its caretaker set
// tonight. The officer reads the same list the planner reads.
export function Shelters() {
  const lang = useLang();
  const { data, error, mutate } = useSWR<OfficerNight>("/night", getAuthed, {
    refreshInterval: 15_000,
  });
  const [q, setQ] = useState("");
  const [zone, setZone] = useState("");
  const zones = useMemo(
    () => [...new Set((data?.shelters ?? []).map((s) => s.zone).filter(Boolean))].sort(),
    [data],
  );
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (data?.shelters ?? [])
      .filter(
        (s) => (!zone || s.zone === zone) && (!needle || s.name.toLowerCase().includes(needle)),
      )
      .sort(
        (a, b) =>
          // Shelters that set beds tonight come first, then by name.
          Number(b.freeBeds !== null) - Number(a.freeBeds !== null) || a.name.localeCompare(b.name),
      );
  }, [data, q, zone]);

  if (error && !data)
    return (
      <ErrorState
        action={
          <button type="button" onClick={() => void mutate()} className="type-label text-brand">
            <T en="Try again" hi="फिर कोशिश करें" />
          </button>
        }
      >
        <T
          en="The shelter list could not be loaded. Sign in again as the night officer."
          hi="रैन बसेरों की सूची लोड नहीं हो सकी। रात के अफ़सर के रूप में फिर साइन इन करें।"
        />
      </ErrorState>
    );
  if (!data)
    return (
      <div className="flex flex-col gap-4" data-testid="shelters-loading">
        <Skeleton className="h-[84px] w-full rounded-panel" />
        <Skeleton className="h-[420px] w-full rounded-panel" />
      </div>
    );
  if (data.shelters.length === 0)
    return (
      <SceneEmpty
        fill
        scene="bed"
        title={<T en="No shelter is saved yet" hi="अभी कोई रैन बसेरा सहेजा नहीं गया" />}
      >
        <T
          en="The list fills from the shelter board harvest."
          hi="यह सूची रैन बसेरा बोर्ड से ली गई जानकारी से भरती है।"
        />
      </SceneEmpty>
    );

  const set = data.shelters.filter((s) => s.freeBeds !== null);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4" data-testid="shelters">
      <StatRow
        stats={[
          { n: data.shelters.length, label: <T en="Night shelters" hi="रैन बसेरे" />, tag: "REAL" },
          { n: zones.length, label: <T en="Zones" hi="क्षेत्र" />, tag: "REAL" },
          {
            n: set.length,
            label: <T en="Set free beds tonight" hi="आज रात खाली बिस्तर दर्ज किए" />,
            tag: "LIVE",
          },
          {
            n: set.reduce((a, s) => a + (s.freeBeds ?? 0), 0),
            label: <T en="Free beds set tonight" hi="आज रात दर्ज खाली बिस्तर" />,
            tag: "LIVE",
            tone: "var(--sheltered)",
          },
        ]}
      />
      <div className={`${PANEL} flex min-h-0 flex-1 flex-col overflow-hidden`}>
        <div className="flex items-center gap-3 border-b border-line px-5 py-3 max-sm:flex-col max-sm:items-stretch max-sm:px-4">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label={lang === "hi" ? "रैन बसेरा खोजें" : "Search shelters"}
            placeholder={lang === "hi" ? "नाम से खोजें" : "Search by name"}
            className={`${FIELD} w-[280px] max-sm:w-full`}
          />
          <select
            value={zone}
            onChange={(e) => setZone(e.target.value)}
            aria-label={lang === "hi" ? "क्षेत्र" : "Zone"}
            className={`${FIELD} w-[180px] max-sm:w-full`}
          >
            <option value="">{lang === "hi" ? "सभी क्षेत्र" : "All zones"}</option>
            {zones.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>
          <p
            className="type-caption ml-auto text-text-2 tabular-nums max-sm:ml-0"
            aria-live="polite"
          >
            <T en={<>{rows.length} shown</>} hi={<>{rows.length} दिख रहे हैं</>} />
          </p>
        </div>
        <div className="type-caption grid grid-cols-[minmax(0,1fr)_150px_150px_110px] gap-x-4 border-b border-line px-5 py-2.5 text-text-3 max-sm:hidden">
          <span>
            <T en="Shelter" hi="रैन बसेरा" />
          </span>
          <span>
            <T en="Zone" hi="क्षेत्र" />
          </span>
          <span>
            <T en="For" hi="किसके लिए" />
          </span>
          <span className="text-right">
            <T en="Free beds" hi="खाली बिस्तर" />
          </span>
        </div>
        {rows.length === 0 ? (
          <p className="type-body-sm px-5 py-8 text-center text-text-2">
            <T en="No shelter matches this search." hi="इस खोज से कोई रैन बसेरा नहीं मिला।" />
          </p>
        ) : (
          <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto lg:max-h-[calc(100dvh-330px)]">
            {rows.map((s) => (
              <li
                key={s.code}
                className="grid grid-cols-[minmax(0,1fr)_150px_150px_110px] items-center gap-x-4 px-5 py-2.5 max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:px-4"
              >
                <span className="min-w-0">
                  <span className="type-label block truncate">{s.name}</span>
                  <span className="type-caption block truncate text-text-2 sm:hidden">
                    {[s.zone, s.purpose].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="type-body-sm truncate text-text-2 max-sm:hidden">{s.zone}</span>
                <span className="type-body-sm truncate text-text-2 max-sm:hidden">
                  {s.purpose ?? ""}
                </span>
                <span className="text-right">
                  {s.freeBeds === null ? (
                    <span className="type-caption text-text-3">
                      <T en="Not set yet" hi="अभी दर्ज नहीं" />
                    </span>
                  ) : (
                    <span className="type-heading tabular-nums">
                      {s.freeBeds}
                      <span className="sr-only"> {s.freeBedsTag}</span>
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
