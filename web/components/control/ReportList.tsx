"use client";

import { Fragment, useState, type ReactNode } from "react";
import useSWR from "swr";
import { istTime } from "@/lib/api";
import { getAuthed } from "@/lib/session";
import type { OfficerReport } from "@/lib/night";
import { DataTag } from "@/components/DataTag";
import { Icon } from "@/components/icons/Icon";
import { Skeleton } from "@/components/States";
import { T } from "@/components/T";
import { useLang } from "@/lib/lang";

const CELL = "px-2 py-2.5 first:pl-4 last:pr-4 whitespace-nowrap";
const HEAD = `${CELL} type-caption py-2 text-left font-[500] text-text-2`;

// Tonight's reports as the officer sees them: when each came in, the rounded
// area, the count and what the reporter attached. The officer may open the
// photo of the spot, which had every face covered before it was saved. The
// exact pin and the note text go only to the assigned crew.
export function ReportList({ reports, head }: { reports: OfficerReport[]; head?: ReactNode }) {
  const people = reports.reduce((sum, r) => sum + r.people, 0);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <div className="flex min-h-[52px] items-center gap-3 border-b border-line px-4 py-2">
        {head ?? (
          <h2 className="type-heading truncate">
            <T en="Tonight's reports" hi="आज रात की सूचनाएँ" />
          </h2>
        )}
        <p className="type-caption ml-auto text-text-2" data-testid="report-count">
          <span className="tabular-nums">{reports.length}</span>{" "}
          <T en={reports.length === 1 ? "report" : "reports"} hi="सूचनाएँ" />,{" "}
          <span className="tabular-nums">{people}</span>{" "}
          <T en={people === 1 ? "person" : "people"} hi={people === 1 ? "व्यक्ति" : "लोग"} />
          <DataTag
            tag={reports[0]?.tag ?? "LIVE"}
            align="end"
            source={{
              en: "Counted from tonight's reports on the public page",
              hi: "सार्वजनिक पेज पर आई आज रात की सूचनाओं से गिना गया",
            }}
          />
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full border-collapse" data-testid="report-list">
          <thead className="sticky top-0 z-[1] bg-panel shadow-[0_1px_0_var(--line)]">
            <tr>
              <th scope="col" className={`${HEAD} w-[84px]`}>
                <T en="Time" hi="समय" />
              </th>
              <th scope="col" className={`${HEAD} w-[22%]`}>
                <T en="Area, about 1 km" hi="इलाक़ा, लगभग 1 किमी" />
              </th>
              <th scope="col" className={`${HEAD} w-[84px]`}>
                <T en="People" hi="लोग" />
              </th>
              <th scope="col" className={`${HEAD} max-sm:hidden`}>
                <T en="Attached" hi="साथ में" />
              </th>
              <th scope="col" className={`${HEAD} w-[168px] max-sm:w-auto`}>
                <T en="Status" hi="स्थिति" />
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {reports.map((r, i) => {
              const key = r.id ?? `${r.at ?? ""}-${i}`;
              const shown = open === key && r.hasPhoto && r.id;
              return (
                <Fragment key={key}>
                  <tr className="type-body-sm">
                    <td className={`${CELL} font-mono text-text-2 tabular-nums`}>
                      {r.at ? istTime(r.at) : ""}
                    </td>
                    <td className={`${CELL} font-mono tabular-nums`}>
                      {r.lat.toFixed(2)}, {r.lng.toFixed(2)}
                    </td>
                    <td className={`${CELL} tabular-nums`}>{r.people}</td>
                    <td className={`${CELL} text-text-2 max-sm:hidden`}>
                      <span className="flex items-center gap-3">
                        {r.hasPhoto && r.id && (
                          <button
                            type="button"
                            aria-expanded={Boolean(shown)}
                            onClick={() => setOpen(shown ? null : key)}
                            className="type-label inline-flex h-8 items-center gap-1.5 rounded-control bg-surface px-2.5 text-text shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-xs)] transition-transform duration-150 active:scale-[0.97]"
                          >
                            <Icon name="camera" size={16} />
                            {shown ? (
                              <T en="Hide photo" hi="फ़ोटो छिपाएँ" />
                            ) : (
                              <T en="View photo" hi="फ़ोटो देखें" />
                            )}
                          </button>
                        )}
                        {r.hasNote && (
                          <span className="inline-flex items-center gap-1">
                            <Icon name="pin" size={16} />
                            <T en="Landmark note" hi="निशानी का नोट" />
                          </span>
                        )}
                        {!r.hasPhoto && !r.hasNote && <T en="Pin only" hi="सिर्फ़ पिन" />}
                      </span>
                    </td>
                    <td className={CELL}>
                      {r.planned ? (
                        <span className="text-text">
                          <T en="In the plan" hi="योजना में" />
                        </span>
                      ) : (
                        <span className="text-text-2">
                          <T en="Waiting for a plan" hi="योजना का इंतज़ार" />
                        </span>
                      )}
                    </td>
                  </tr>
                  {shown && (
                    <tr>
                      <td colSpan={5} className="bg-surface-sunken px-4 py-3">
                        <ReportPhoto id={r.id!} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="type-caption flex items-center gap-1.5 border-t border-line bg-panel px-4 py-2 text-text-2">
        <Icon name="no-photo" size={16} />
        <T
          en="Photos have every face covered. The exact spot and the note go only to the crew sent there."
          hi="फ़ोटो में हर चेहरा ढका होता है। सटीक जगह और नोट सिर्फ़ वहाँ भेजी गई क्रू को मिलते हैं।"
        />
      </p>
    </>
  );
}

// The photo of the spot, fetched only when the officer asks for it. The link
// lasts 15 minutes, so it is not fetched again while the row stays open.
function ReportPhoto({ id }: { id: string }) {
  const { data, error } = useSWR<{ url: string }>(`/night/reports/${id}/photo`, getAuthed, {
    revalidateOnFocus: false,
    refreshInterval: 0,
  });
  const lang = useLang();
  if (error)
    return (
      <p role="alert" className="type-body-sm text-text-2">
        <T
          en="The photo did not load. It may have been removed with its report."
          hi="फ़ोटो लोड नहीं हुई। हो सकता है वह अपनी सूचना के साथ हट गई हो।"
        />
      </p>
    );
  if (!data) return <Skeleton className="aspect-[16/10] w-full max-w-[420px] rounded-tile" />;
  return (
    <figure className="flex flex-wrap items-end gap-4" data-testid="report-photo">
      <a href={data.url} target="_blank" rel="noreferrer" className="block w-full max-w-[420px]">
        <img
          src={data.url}
          alt={
            lang === "hi"
              ? "सूचना के साथ आई जगह की फ़ोटो"
              : "The photo of the spot sent with the report"
          }
          className="aspect-[16/10] w-full rounded-tile bg-surface object-cover shadow-[0_0_0_1px_var(--line)]"
        />
      </a>
      <figcaption className="type-caption max-w-[26em] text-text-2">
        <T
          en="Photo of the spot. Faces were covered before it was saved. It is deleted with the report."
          hi="जगह की फ़ोटो। सेव होने से पहले चेहरे ढक दिए गए। यह सूचना के साथ मिट जाती है।"
        />
      </figcaption>
    </figure>
  );
}
