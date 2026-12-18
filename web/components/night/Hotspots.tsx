import type { Hotspot } from "@/lib/replay";
import { REASONS } from "@/lib/night";
import { DataTag } from "@/components/DataTag";
import { T } from "@/components/T";
import { PANEL } from "./Scenes";

const TH = "type-caption h-9 font-[500] text-text-3";

// The morning view: refusals by area and reason, most first. No map heat, no chart.
export function Hotspots({ hotspots }: { hotspots: Hotspot[] }) {
  const rows = [...hotspots].sort((a, b) => b.refusals - a.refusals || b.people - a.people);
  const tag = rows[0]?.tag ?? "LIVE";
  return (
    <div className={`${PANEL} overflow-hidden`}>
      <table className="w-full border-collapse" data-testid="hotspot-table">
        <caption className="type-heading px-5 pt-4 pb-3 text-left text-text">
          <T
            en="Refusals tonight by area and the reason people gave"
            hi="आज रात इलाके और लोगों की बताई वजह के हिसाब से मना करने वाले"
          />
        </caption>
        <thead>
          <tr className="border-y border-line bg-panel">
            <th scope="col" className={`${TH} pr-2 pl-5 text-left`}>
              <T en="Area" hi="इलाका" />
            </th>
            <th scope="col" className={`${TH} px-2 text-left`}>
              <T en="Reason" hi="वजह" />
            </th>
            <th scope="col" className={`${TH} px-2 text-right`}>
              <T en="Refusals" hi="मना" />
            </th>
            <th scope="col" className={`${TH} pr-5 pl-2 text-right`}>
              <span className="inline-flex items-center gap-2">
                <T en="People" hi="लोग" />
                <DataTag
                  tag={tag}
                  align="end"
                  source="Counted from tonight's refused stops when the night closed"
                />
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((h) => {
            const r = REASONS.find((x) => x.id === h.reason);
            return (
              <tr
                key={`${h.zone}-${h.reason}`}
                className="h-11 border-b border-line last:border-b-0"
                data-testid="hotspot-row"
              >
                <td className="type-body-sm pr-2 pl-5 font-[500]">{h.zone}</td>
                <td className="type-body-sm px-2 text-text-2">
                  {r ? <T en={r.en} hi={r.hi} /> : h.reason}
                </td>
                <td className="type-label px-2 text-right tabular-nums">{h.refusals}</td>
                <td className="type-label pr-5 pl-2 text-right tabular-nums">{h.people}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
