"use client";

import type { ReactNode } from "react";
import { istTime } from "@/lib/api";
import type { OfficerReport } from "@/lib/night";
import { DataTag } from "@/components/DataTag";
import { Icon } from "@/components/icons/Icon";
import { T } from "@/components/T";

const CELL = "px-2 py-2.5 first:pl-4 last:pr-4 whitespace-nowrap";
const HEAD = `${CELL} type-caption py-2 text-left font-[500] text-text-2`;

// The area as a place name: the shelter nearest the rounded spot. Falls
// back to the rounded spot itself when no shelter is known.
function areaWords(r: OfficerReport) {
  return r.area ? (
    <T en={`Near ${r.area}`} hi={`${r.area} के पास`} />
  ) : (
    <span className="font-mono tabular-nums">
      {r.lat.toFixed(2)}, {r.lng.toFixed(2)}
    </span>
  );
}

// Tonight's reports as the officer sees them: when each came in, the rounded
// area, the count and what the reporter attached. Picking a row opens that
// report on the map, with the photo of the spot when there is one. The exact
// pin goes only to the assigned crew.
export function ReportList({
  reports,
  head,
  focus = null,
  onFocus,
}: {
  reports: OfficerReport[];
  head?: ReactNode;
  // The report shown on the map, and how to pick one.
  focus?: string | null;
  onFocus?: (id: string | null) => void;
}) {
  const people = reports.reduce((sum, r) => sum + r.people, 0);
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
              <th scope="col" className={`${HEAD} w-[1%] pr-6`}>
                <T en="Area" hi="इलाक़ा" />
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
              const shown = Boolean(r.id) && r.id === focus;
              return (
                <tr
                  key={key}
                  className={`type-body-sm transition-colors duration-150 ${
                    r.id && r.id === focus ? "bg-brand-tint" : ""
                  }`}
                >
                  <td className={`${CELL} font-mono text-text-2 tabular-nums`}>
                    {r.at ? istTime(r.at) : ""}
                  </td>
                  <td className={CELL}>
                    {r.id && onFocus ? (
                      <button
                        type="button"
                        onClick={() => onFocus(r.id!)}
                        aria-pressed={r.id === focus}
                        data-testid="report-locate"
                        className="inline-flex h-8 items-center gap-1.5 rounded-control px-2 -ml-2 text-brand transition-colors duration-150 hover:bg-brand-tint hover:text-brand-hover"
                      >
                        <Icon name="pin-rounded" size={16} />
                        <span className="max-w-[220px] truncate max-sm:max-w-[132px]">
                          {areaWords(r)}
                        </span>
                        <span className="sr-only">
                          <T en="Show on the map" hi="नक्शे पर दिखाएँ" />
                        </span>
                      </button>
                    ) : (
                      areaWords(r)
                    )}
                  </td>
                  <td className={`${CELL} tabular-nums`}>{r.people}</td>
                  <td className={`${CELL} w-full max-w-0 text-text-2 max-sm:hidden`}>
                    <span className="flex min-w-0 items-center gap-3">
                      {r.hasPhoto && r.id && (
                        <button
                          type="button"
                          aria-expanded={shown}
                          onClick={() => onFocus?.(shown ? null : r.id!)}
                          className="type-label inline-flex h-8 shrink-0 items-center gap-1.5 rounded-control bg-surface px-2.5 text-text shadow-[var(--highlight),0_0_0_1px_var(--line-strong),var(--sh-xs)] transition-transform duration-150 active:scale-[0.97]"
                        >
                          <Icon name="camera" size={16} />
                          {shown ? (
                            <T en="Hide photo" hi="फ़ोटो छिपाएँ" />
                          ) : (
                            <T en="View photo" hi="फ़ोटो देखें" />
                          )}
                        </button>
                      )}
                      {r.note && (
                        <span
                          className="min-w-0 truncate text-text"
                          title={r.note}
                          data-testid="report-note"
                        >
                          {r.note}
                        </span>
                      )}
                      {!r.hasPhoto && !r.note && <T en="Pin only" hi="सिर्फ़ पिन" />}
                    </span>
                  </td>
                  <td className={CELL}>
                    {r.planned ? (
                      <span className="text-text">
                        <span className="max-sm:hidden">
                          <T en="In the plan" hi="योजना में" />
                        </span>
                        <span className="sm:hidden">
                          <T en="Planned" hi="योजना में" />
                        </span>
                      </span>
                    ) : (
                      <span className="text-text-2">
                        <span className="max-sm:hidden">
                          <T en="Waiting for a plan" hi="योजना का इंतज़ार" />
                        </span>
                        <span className="sm:hidden">
                          <T en="Waiting" hi="इंतज़ार" />
                        </span>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="type-caption flex items-center gap-1.5 border-t border-line bg-panel px-4 py-2 text-text-2">
        <Icon name="no-photo" size={16} />
        <T
          en="Tap a report to open it on the map. Photos have every face covered. The exact spot goes only to the crew sent there."
          hi="नक्शे पर खोलने के लिए सूचना दबाएँ। फ़ोटो में हर चेहरा ढका होता है। सटीक जगह सिर्फ़ वहाँ भेजी गई क्रू को मिलती है।"
        />
      </p>
    </>
  );
}
