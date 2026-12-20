// Calls to the Basera API. Locally this is scripts/dev-api.ts.

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export type Tag = "REAL" | "ESTIMATE" | "LIVE" | "SIMULATED" | "AI WRITTEN";
export type Severity = "mild" | "cold" | "severe";

export interface ColdCheck {
  station: string;
  minC: number;
  normalC: number | null;
  departure: number | null;
  severity: Severity;
  readAt: string;
  tag: Tag;
  source: string;
  normalSource: string;
}

export interface ShelterTonight {
  code: string;
  name: string | null;
  type: string | null;
  zone: string | null;
  driveMinutes: number;
  driveTag: Tag;
  freeBeds: number | null;
  freeBedsTag: Tag;
  basedOn: string | null;
  setAt: string | null;
}

export interface Tonight {
  night: string;
  origin: { id: string; name: string; nameHi: string };
  coldCheck: ColdCheck | null;
  shelters: ShelterTonight[];
  freeBedsNear: { total: number | null; tag: Tag; shelters: number };
  reportsTonight: { reports: number; people: number; tag: Tag };
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}

// A request that hangs gives up after this long, so a spinner never sticks.
const TIMEOUT_MS = 15_000;
// A post may carry a photo, and a sleeping server takes a while to wake.
const POST_TIMEOUT_MS = 60_000;

export function withTimeout(init: RequestInit = {}, ms = TIMEOUT_MS): RequestInit {
  if (typeof AbortSignal === "undefined" || typeof AbortSignal.timeout !== "function") return init;
  return { ...init, signal: AbortSignal.timeout(ms) };
}

// A reply that is not JSON, such as a gateway page, becomes a plain ApiError.
export async function readJson<T>(res: Response): Promise<T> {
  try {
    return (await res.json()) as T;
  } catch {
    throw new ApiError(res.status, "bad_json");
  }
}

export async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, withTimeout());
  if (!res.ok) throw new ApiError(res.status, (await res.json().catch(() => ({}))).error ?? "");
  return readJson<T>(res);
}

export async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(
    `${API_URL}${path}`,
    withTimeout(
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      },
      POST_TIMEOUT_MS,
    ),
  );
  if (!res.ok) throw new ApiError(res.status, (await res.json().catch(() => ({}))).error ?? "");
  return readJson<T>(res);
}

// "2026-12-17" to "17 Dec 2026"
export function shortDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  const month = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ][m - 1];
  return `${d} ${month} ${y}`;
}

// IST clock time from an ISO string, "18:02".
export function istTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  });
}
