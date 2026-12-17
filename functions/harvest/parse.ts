// Parses one saved shelter board detail page (already stripped of contacts).

export interface NightCount {
  // Night as YYYY-MM-DD.
  date: string;
  // People counted that night. Null when the board has no report for it.
  night: number | null;
  day: number | null;
}

export interface ShelterPage {
  code: string;
  name: string | null;
  status: string | null;
  capacity: number | null;
  type: string | null;
  cluster: string | null;
  purpose: string | null;
  district: string | null;
  division: string | null;
  lat: number | null;
  lng: number | null;
  nights: NightCount[];
}

// Rough Delhi bounds, used to sort out swapped or empty coordinates.
const LAT = [28.3, 29.0];
const LNG = [76.8, 77.4];
const inRange = (n: number, [lo, hi]: number[]) => n >= lo! && n <= hi!;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function field(html: string, label: string): string | null {
  const m = html.match(new RegExp(`<td>\\s*${escape(label)}\\s*</td>\\s*<td>([\\s\\S]*?)</td>`));
  if (!m) return null;
  const value = m[1]!
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return value === "" ? null : value;
}

function toInt(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value)) return null;
  return Number(value);
}

function coordinates(html: string): { lat: number | null; lng: number | null } {
  const read = (name: string) => {
    const m = html.match(new RegExp(`var ${name}\\s*=\\s*([-\\d.]+)\\s*;`));
    return m ? Number(m[1]) : NaN;
  };
  const a = read("lat");
  const b = read("lng");
  // The board sometimes swaps the two labels, so go by value.
  if (inRange(a, LAT) && inRange(b, LNG)) return { lat: a, lng: b };
  if (inRange(b, LAT) && inRange(a, LNG)) return { lat: b, lng: a };
  return { lat: null, lng: null };
}

// Turns a dd/mm label into a date, choosing the year that keeps it on or
// before the day the page was saved.
function labelDate(label: string, savedOn: string): string {
  const [dd, mm] = label.split("/").map(Number) as [number, number];
  const saved = new Date(`${savedOn}T00:00:00Z`);
  let year = saved.getUTCFullYear();
  if (Date.UTC(year, mm - 1, dd) > saved.getTime()) year -= 1;
  return `${year}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
}

function nights(html: string, savedOn: string): NightCount[] {
  const start = html.indexOf("Last 30 days occupancy</h2>");
  if (start < 0) throw new Error("occupancy table not found");
  const table = html.slice(start, html.indexOf("</table>", start));

  const bars = [...table.matchAll(/title="(Day|Night)\s*(\d*)\s*"/g)].map((m) => ({
    kind: m[1],
    value: m[2] === "" ? null : Number(m[2]),
  }));
  const labels = [...table.matchAll(/>(\d{2}\/\d{2})</g)].map((m) => m[1]!);
  if (bars.length !== labels.length * 2) {
    throw new Error(`expected ${labels.length * 2} bars, found ${bars.length}`);
  }

  return labels.map((label, i) => {
    const day = bars[i * 2]!;
    const night = bars[i * 2 + 1]!;
    if (day.kind !== "Day" || night.kind !== "Night") throw new Error("bars out of order");
    return { date: labelDate(label, savedOn), day: day.value, night: night.value };
  });
}

export function parseDetailPage(html: string, savedOn: string): ShelterPage {
  const code = field(html, "NS Code");
  if (!code) throw new Error("no NS Code on page");
  return {
    code,
    name: field(html, "NS Name"),
    status: field(html, "Status"),
    capacity: toInt(field(html, "Capacity")),
    type: field(html, "Type"),
    cluster: field(html, "Group"),
    purpose: field(html, "Purpose"),
    district: field(html, "Revenue Dist Name"),
    division: field(html, "Division"),
    ...coordinates(html),
    nights: nights(html, savedOn),
  };
}

export interface FreeBedsEstimate {
  freeBeds: number;
  // The reported night the estimate rests on.
  basedOn: string;
}

// Capacity minus the latest reported night, if that night is recent enough.
// No report in the window means no estimate, never a guess.
export function estimateFreeBeds(
  capacity: number | null,
  counts: NightCount[],
  tonight: string,
  maxAgeNights = 3,
): FreeBedsEstimate | null {
  if (!capacity) return null;
  const latest = [...counts]
    .filter((n) => n.night !== null && n.date < tonight)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!latest) return null;
  const ageNights = (Date.parse(tonight) - Date.parse(latest.date)) / 86_400_000;
  if (ageNights > maxAgeNights) return null;
  return { freeBeds: Math.max(0, capacity - latest.night!), basedOn: latest.date };
}
