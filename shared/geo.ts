// Small geo helpers shared by handlers.

export interface Point {
  lat: number;
  lng: number;
}

// Public views never show more than 2 decimals (about 1 km).
export function roundPoint({ lat, lng }: Point): Point {
  return { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100 };
}

export function insideDelhi({ lat, lng }: Point): boolean {
  return lat >= 28.3 && lat <= 29.0 && lng >= 76.8 && lng <= 77.4;
}

// Straight line distance in km.
export function distanceKm(a: Point, b: Point): number {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLng = (b.lng - a.lng) * r;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// Where the public page measures from until a visitor picks a place.
export const ORIGINS = {
  "kashmere-gate": { name: "Kashmere Gate", nameHi: "कश्मीरी गेट", lat: 28.6675, lng: 77.2283 },
} as const;

export type OriginId = keyof typeof ORIGINS;

// A night runs 22:00 to 04:00 IST. Anything before 06:00 belongs to the
// night that started the evening before.
export function nightOf(now: Date): string {
  const ist = new Date(now.getTime() + 330 * 60_000);
  if (ist.getUTCHours() < 6) ist.setUTCDate(ist.getUTCDate() - 1);
  return ist.toISOString().slice(0, 10);
}
