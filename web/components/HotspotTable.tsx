import type { Hotspot } from "@/lib/replay";
import { REASONS } from "@/lib/night";
import { DataTag } from "./DataTag";

// The morning view: refusals by area and reason, most first. No map heat, no chart.
export function HotspotTable({ hotspots }: { hotspots: Hotspot[] }) {
  const rows = [...hotspots].sort((a, b) => b.refusals - a.refusals || b.people - a.people);
  const tag = rows[0]?.tag ?? "LIVE";
  return (
    <table className="w-full border-collapse" data-testid="hotspot-table">
      <caption className="type-body-sm pb-2 text-left text-text-2">
        Refusals tonight by area and the reason people gave
      </caption>
      <thead>
        <tr className="border-b border-line">
          <th scope="col" className="type-label h-10 px-2 text-left font-[500] text-text-2">
            Area
          </th>
          <th scope="col" className="type-label h-10 px-2 text-left font-[500] text-text-2">
            Reason
          </th>
          <th scope="col" className="type-label h-10 px-2 text-right font-[500] text-text-2">
            Refusals
          </th>
          <th scope="col" className="type-label h-10 px-2 text-right font-[500] text-text-2">
            <span className="inline-flex items-center gap-2">
              People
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
              className="h-12 border-b border-line"
              data-testid="hotspot-row"
            >
              <td className="type-body-sm px-2">{h.zone}</td>
              <td className="type-body-sm px-2">
                {r ? (
                  <>
                    {r.en}{" "}
                    <span lang="hi" className="text-text-2">
                      {r.hi}
                    </span>
                  </>
                ) : (
                  h.reason
                )}
              </td>
              <td className="type-mono px-2 text-right">{h.refusals}</td>
              <td className="type-mono px-2 text-right">{h.people}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
