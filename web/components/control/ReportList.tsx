"use client";

import { istTime } from "@/lib/api";
import type { OfficerReport } from "@/lib/night";
import { DataTag } from "@/components/DataTag";
import { Icon } from "@/components/icons/Icon";
import { T } from "@/components/T";

const CELL = "px-1.5 py-2.5 first:pl-4 last:pr-4";
const HEAD = `${CELL} type-caption py-2 text-left font-[500] text-text-2`;

// Tonight's reports as the officer sees them before the plan is built: when
// each came in, the rounded area, the count and what the reporter attached.
// The exact pin, the note and the photo go only to the assigned crew.
export function ReportList({ reports }: { reports: OfficerReport[] }) {
  const people = reports.reduce((sum, r) => sum + r.people, 0);
  return (
    <>
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <h2 className="type-heading truncate">
          <T en="Tonight's reports" hi="आज रात की सूचनाएँ" />
        </h2>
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
        <table className="w-full table-fixed border-collapse" data-testid="report-list">
          <thead className="sticky top-0 z-[1] bg-panel shadow-[0_1px_0_var(--line)]">
            <tr>
              <th scope="col" className={`${HEAD} w-20`}>
                <T en="Time" hi="समय" />
              </th>
              <th scope="col" className={HEAD}>
                <T en="Area, about 1 km" hi="इलाक़ा, लगभग 1 किमी" />
              </th>
              <th scope="col" className={`${HEAD} w-16 text-right`}>
                <T en="People" hi="लोग" />
              </th>
              <th scope="col" className={`${HEAD} w-36 max-sm:hidden`}>
                <T en="Attached" hi="साथ में" />
              </th>
              <th scope="col" className={`${HEAD} w-32`}>
                <T en="Status" hi="स्थिति" />
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {reports.map((r, i) => (
              <tr key={`${r.at ?? ""}-${i}`} className="type-body-sm">
                <td className={`${CELL} font-mono text-text-2 tabular-nums`}>
                  {r.at ? istTime(r.at) : ""}
                </td>
                <td className={`${CELL} truncate font-mono tabular-nums`}>
                  {r.lat.toFixed(2)}, {r.lng.toFixed(2)}
                </td>
                <td className={`${CELL} text-right tabular-nums`}>{r.people}</td>
                <td className={`${CELL} text-text-2 max-sm:hidden`}>
                  <span className="flex items-center gap-3">
                    {r.hasPhoto && (
                      <span className="inline-flex items-center gap-1">
                        <Icon name="camera" size={16} />
                        <T en="Photo" hi="फ़ोटो" />
                      </span>
                    )}
                    {r.hasNote && (
                      <span className="inline-flex items-center gap-1">
                        <Icon name="pin" size={16} />
                        <T en="Note" hi="नोट" />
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
            ))}
          </tbody>
        </table>
      </div>
      <p className="type-caption flex items-center gap-1.5 border-t border-line bg-panel px-4 py-2 text-text-2">
        <Icon name="no-photo" size={16} />
        <T
          en="The exact spot, the note and the photo go only to the crew sent there."
          hi="सटीक जगह, नोट और फ़ोटो सिर्फ़ वहाँ भेजी गई क्रू को मिलते हैं।"
        />
      </p>
    </>
  );
}
