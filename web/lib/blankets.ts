// What the Blanket Run API returns, and the words for its items.

import type { Tag } from "./api";
import type { Words } from "./lang";

export type Item = "blanket" | "jacket";
export const ITEMS: Item[] = ["blanket", "jacket"];
export type BundleStatus =
  "AVAILABLE" | "CLAIMED" | "PICKED_UP" | "RETURNING" | "DELIVERED" | "MISSING";

export interface BoardBundle {
  id: string;
  item: Item;
  size: number;
  status: BundleStatus;
  tag: Tag;
  dropName: string | null;
}
export interface BoardPoint {
  id: string;
  name: string;
  nameHi: string;
  landmark: string;
  lat: number;
  lng: number;
  tag: Tag;
  // Only a signed in volunteer is sent the stock at a point.
  bundles?: BoardBundle[];
}
export interface BoardNeed {
  code: string;
  name: string;
  item: Item;
  asked: number;
  received: number;
  onTheWay: number;
  lat?: number;
  lng?: number;
  // The collection point nearest to this shelter.
  point?: string | null;
  tag: Tag;
}
export interface Honours {
  carriers: {
    number: number;
    name: { en: string; hi: string } | null;
    bundles: number;
    items: number;
  }[];
  gifts: { point: string; pointHi: string | null; bundles: number; items: number }[];
  tag: Tag;
}
export interface Board {
  night: string;
  honours?: Honours;
  totals: { waiting: number; onTheWay: number; delivered: number };
  handedOut: { blankets: number; tag: Tag };
  points: BoardPoint[];
  needs: BoardNeed[];
}
export interface Mine {
  point: { id: string; name: string; landmark: string };
  bundle: string;
  item: Item;
  size: number;
  status: BundleStatus;
  dropName: string | null;
  dropMinutes: number | null;
  dropChanged: boolean;
  holdUntil: string | null;
}
export interface RunView extends Board {
  mine: Mine | null;
}
export interface AskView {
  night: string;
  asks: { item: Item; asked: number; received: number; onTheWay: number }[];
  onTheWay: BoardBundle[];
  moved?: number;
}
export interface Given {
  item: Item;
  size: number;
  status: BundleStatus;
  pointName: string;
  dropName: string | null;
  deliveredAt: string | null;
}

export const MAX_GIFT = 20;
export const MAX_ASK = 200;

// "1 blanket", "3 jackets". Hindi keeps one form.
export function itemWords(item: Item, n: number): Words {
  const en = item === "blanket" ? "blanket" : "jacket";
  return { en: n === 1 ? en : `${en}s`, hi: item === "blanket" ? "कंबल" : "जैकेट" };
}
export const ITEM_NAME: Record<Item, Words> = {
  blanket: { en: "Blankets", hi: "कंबल" },
  jacket: { en: "Jackets", hi: "जैकेट" },
};

// How much shelters still need of one item, with what is on the way left out.
export function stillNeeded(needs: BoardNeed[], item: Item): number {
  return needs
    .filter((n) => n.item === item)
    .reduce((sum, n) => sum + Math.max(0, n.asked - n.received - n.onTheWay), 0);
}

// Straight line distance in km, worked out on the phone and never sent.
export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}
