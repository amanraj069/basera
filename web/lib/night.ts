// Types and words for the night screens.

import type { ColdCheck, Tag } from "./api";
import type { Words } from "./lang";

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
  // The road the van drives tonight, from its base shelter through each
  // stop and that stop's shelter. Null when no route came back.
  route?: {
    base: { code: string; name: string };
    line: [number, number][];
    minutes: number;
    km: number;
  } | null;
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
  cancelledAt?: string;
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
  reports: OfficerReport[];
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

export const WORDS_HI: Record<Display, string> = {
  sheltered: "आश्रय में",
  waiting: "इंतज़ार",
  escalated: "ऊपर भेजा गया",
  refused: "मना किया, कंबल दिया",
  medical: "मेडिकल मदद",
  revisit: "फिर जाना है",
  not_started: "शुरू नहीं हुआ",
};

export const wordsOf = (d: Display): Words => ({ en: WORDS[d], hi: WORDS_HI[d] });

// Why a stop was escalated, as the workflow records it.
const ESCALATION_HI: Record<string, string> = {
  "crew did not answer in time": "क्रू ने समय पर जवाब नहीं दिया",
  "no crew accepted the run": "किसी क्रू ने रन स्वीकार नहीं किया",
  "no shelter confirmed the bed": "किसी आश्रय ने बिस्तर पक्का नहीं किया",
  "not dropped at a shelter in time": "समय पर आश्रय नहीं पहुँचाया गया",
};

export const escalationWords = (why: string): Words => ({
  en: why.charAt(0).toUpperCase() + why.slice(1),
  hi: ESCALATION_HI[why] ?? why,
});

export const REASONS = [
  { id: "theft_fear", hi: "चोरी का डर", en: "Theft fear" },
  { id: "family", hi: "परिवार", en: "Family" },
  { id: "hygiene", hi: "सफ़ाई", en: "Hygiene" },
  { id: "belongings", hi: "सामान", en: "Belongings" },
  { id: "other", hi: "अन्य", en: "Other" },
] as const;

export const reasonWord = (id?: string | null) => REASONS.find((r) => r.id === id)?.en ?? id ?? "";

export const reasonWords = (id?: string | null): Words => {
  const r = REASONS.find((x) => x.id === id);
  return r ? { en: r.en, hi: r.hi } : { en: id ?? "", hi: id ?? "" };
};

// The step a stop has reached, for tables.
export function stepOf(s: Stop): string {
  return stepWordsOf(s).en;
}

export function stepWordsOf(s: Pick<Stop, "state">): Words {
  switch (s.state) {
    case "planned":
      return { en: "Planned", hi: "योजना में" };
    case "approved":
      return { en: "Approved", hi: "मंज़ूर" };
    case "accepted":
      return { en: "Accepted", hi: "स्वीकार" };
    case "picked_up":
      return { en: "Picked up", hi: "गाड़ी में बैठाया" };
    default:
      return wordsOf(displayOf(s.state));
  }
}

export const stopLabel = (s: Pick<Stop, "van" | "stop" | "revisit">) =>
  `${s.van}.${s.stop}${s.revisit ? " revisit" : ""}`;

// A report as the officer sees it: rounded, with no note text and no photo.
export interface OfficerReport {
  id?: string;
  lat: number;
  lng: number;
  people: number;
  tag: Tag;
  planned: boolean;
  // The nearest shelter to the rounded spot, used as the area's name.
  area?: string | null;
  at?: string | null;
  hasNote?: boolean;
  note?: string | null;
  hasPhoto?: boolean;
}
