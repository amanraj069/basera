// Types and words for the night screens.

import type { ColdCheck, Tag } from "./api";

export type StopState =
  | "planned"
  | "approved"
  | "accepted"
  | "picked_up"
  | "sheltered"
  | "refused"
  | "revisit_queued"
  | "medical"
  | "escalated";

export type Display =
  "sheltered" | "waiting" | "escalated" | "refused" | "medical" | "revisit" | "not_started";

export interface HistoryEntry {
  at: string;
  step: string;
  refusalReason?: string;
}

export interface Stop {
  van: number;
  stop: number;
  revisit: boolean;
  state: StopState;
  people: number;
  lat: number;
  lng: number;
  zone: string | null;
  crew: string;
  shelter: {
    code: string;
    name: string;
    zone: string;
    driveMinutes: number;
    freeBedsTag: Tag;
  } | null;
  refusalReason?: string | null;
  escalatedBecause?: string;
  history?: HistoryEntry[];
  awaitKey?: string;
  awaitKind?: string;
  awaitDeadline?: string;
  tag: Tag;
  tries?: number;
}

export interface Van {
  van: number;
  crew: string;
  state: string;
  stops: number;
  awaitKey?: string;
  awaitKind?: string;
  awaitDeadline?: string;
  tag: Tag;
}

export interface Outcome {
  sheltered: number;
  refused: number;
  medical: number;
  escalated: number;
  revisits: number;
  revisitsSheltered: number;
  stops: number;
  people: number;
}

export interface Run {
  runId?: string;
  demo?: boolean;
  planState?: string;
  planSeverity?: "mild" | "cold" | "severe";
  planSeverityTag?: Tag;
  awaitKey?: string;
  awaitKind?: string;
  awaitDeadline?: string;
  outcome?: Outcome;
  outcomeTag?: Tag;
}

export interface ShelterMarker {
  code: string;
  name: string;
  zone: string;
  purpose: string | null;
  lat: number;
  lng: number;
  freeBeds: number | null;
  freeBedsTag: Tag;
}

export interface OfficerNight {
  night: string;
  run: Run | null;
  coldCheck: ColdCheck | null;
  vans: Van[];
  stops: Stop[];
  reports: { lat: number; lng: number; people: number; tag: Tag; planned: boolean }[];
  shelters: ShelterMarker[];
}

export interface Briefing {
  text: string;
  source: "model" | "template";
  why: string | null;
  planted: boolean;
  tag: Tag;
  audioUrl: string | null;
  at: string;
}

export interface CrewRun {
  night: string;
  run: Run | null;
  coldCheck: ColdCheck | null;
  van: Van | null;
  briefing: Briefing | null;
  stops: Stop[];
}

export interface ShelterMe {
  night: string;
  shelter: { code: string; name: string; capacity: number | null; zone: string | null } | null;
  beds: { freeBeds: number | null; tag: Tag; setAt: string | null; basedOn: string | null } | null;
  arrivals: Stop[];
}

export function displayOf(state: StopState): Display {
  switch (state) {
    case "sheltered":
      return "sheltered";
    case "refused":
      return "refused";
    case "medical":
      return "medical";
    case "escalated":
      return "escalated";
    case "revisit_queued":
      return "revisit";
    case "planned":
      return "not_started";
    default:
      return "waiting";
  }
}

export const WORDS: Record<Display, string> = {
  sheltered: "Sheltered",
  waiting: "Waiting",
  escalated: "Escalated",
  refused: "Refused, blanket given",
  medical: "Medical handoff",
  revisit: "Revisit queued",
  not_started: "Not started",
};

export const REASONS = [
  { id: "theft_fear", hi: "चोरी का डर", en: "Theft fear" },
  { id: "family", hi: "परिवार", en: "Family" },
  { id: "hygiene", hi: "सफ़ाई", en: "Hygiene" },
  { id: "belongings", hi: "सामान", en: "Belongings" },
  { id: "other", hi: "अन्य", en: "Other" },
] as const;

export const reasonWord = (id?: string | null) => REASONS.find((r) => r.id === id)?.en ?? id ?? "";

// The step a stop has reached, for tables.
export function stepOf(s: Stop): string {
  switch (s.state) {
    case "planned":
      return "Planned";
    case "approved":
      return "Approved";
    case "accepted":
      return "Accepted";
    case "picked_up":
      return "Picked up";
    default:
      return WORDS[displayOf(s.state)];
  }
}

export const stopLabel = (s: Pick<Stop, "van" | "stop" | "revisit">) =>
  `${s.van}.${s.stop}${s.revisit ? " revisit" : ""}`;
