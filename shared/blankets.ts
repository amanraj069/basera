// Blanket Run: donated bundles at collection points, and the shelters that
// asked for them. Pure rules live here so code decides every number.

export const BLANKET_ITEMS = ["blanket", "jacket"] as const;
export type BlanketItem = (typeof BLANKET_ITEMS)[number];

export type BundleStatus =
  | "AVAILABLE"
  | "CLAIMED"
  | "PICKED_UP"
  | "RETURNING"
  | "DELIVERED"
  // A volunteer reached the point and the bundle was not there.
  | "MISSING";

// How long a claim holds before the bundle opens again.
export const CLAIM_HOLD_MS = 30 * 60 * 1000;
export const DEMO_CLAIM_HOLD_MS = 30 * 1000;
export const MAX_ASK = 200;
// The most one donor can leave as one bundle.
export const MAX_GIFT = 20;

export interface Bundle {
  point: string;
  id: string;
  item: BlanketItem;
  size: number;
  status: BundleStatus;
  claimId?: string;
  volunteer?: string;
  drop?: string;
  dropName?: string;
  dropChanged?: boolean;
  claimedAt?: string;
  holdUntil?: string;
  deliveredNight?: string;
  deliveredAt?: string;
  // SIMULATED for seeded stock, LIVE for a bundle a donor left tonight.
  tag?: "SIMULATED" | "LIVE";
  track?: string;
}

// One shelter's ask for one item tonight. room is asked minus received
// minus incoming, kept on the item so a write can check it.
export interface Need {
  code: string;
  name: string;
  item: BlanketItem;
  asked: number;
  received: number;
  incoming: number;
  room: number;
  lat: number;
  lng: number;
}

// The nearest shelter by drive time that still has room for the whole bundle.
export function pickDrop<T extends Pick<Need, "code" | "room">>(
  needs: T[],
  minutes: (number | null)[],
  size: number,
): (T & { minutes: number }) | null {
  let best: (T & { minutes: number }) | null = null;
  needs.forEach((n, i) => {
    const m = minutes[i];
    if (m === null || m === undefined || n.room < size) return;
    if (!best || m < best.minutes || (m === best.minutes && n.code < best.code)) {
      best = { ...n, minutes: m };
    }
  });
  return best;
}

// When an ask drops below what is on the way, the newest claims move first.
export function newestFirst<T extends Pick<Bundle, "claimedAt" | "id">>(bundles: T[]): T[] {
  return [...bundles].sort(
    (a, b) => (b.claimedAt ?? "").localeCompare(a.claimedAt ?? "") || a.id.localeCompare(b.id),
  );
}

// Board totals are always the sum of the bundles, never a stored counter.
export function boardTotals(
  bundles: Pick<Bundle, "status" | "size" | "deliveredNight">[],
  night: string,
) {
  const totals = { waiting: 0, onTheWay: 0, delivered: 0 };
  for (const b of bundles) {
    if (b.status === "AVAILABLE") totals.waiting += b.size;
    else if (b.status === "CLAIMED" || b.status === "PICKED_UP") totals.onTheWay += b.size;
    else if (b.status === "DELIVERED" && b.deliveredNight === night) totals.delivered += b.size;
  }
  return totals;
}
