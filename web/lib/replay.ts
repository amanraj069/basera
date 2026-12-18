import type { ColdCheck, Tag } from "./api";
import { reasonWord, type Outcome, type ShelterMarker, type Stop, type StopState } from "./night";

export interface ReplayStop {
  van: number;
  stop: number;
  revisit: boolean;
  people: number;
  lat: number;
  lng: number;
  zone: string | null;
  shelter: { code: string; name: string; driveMinutes: number } | null;
  state: StopState;
  refusalReason: string | null;
  escalatedBecause: string | null;
  tag: Tag;
  history: { at: string; step: string; reason?: string }[];
}

export interface ReplayEvent {
  at: string;
  van: number;
  stop: number;
  revisit: boolean;
  step: string;
  state: StopState | null;
  reason: string | null;
  people: number;
  tag: Tag;
}

export interface Hotspot {
  zone: string;
  reason: string;
  refusals: number;
  people: number;
  tag: Tag;
}

export interface Replay {
  night: string;
  runId: string;
  demo: boolean;
  tag: Tag;
  savedAt: string | null;
  severity: string | null;
  severityTag: Tag | null;
  coldCheck: ColdCheck | null;
  outcome: Outcome | null;
  outcomeTag: Tag | null;
  stops: ReplayStop[];
  events: ReplayEvent[];
  hotspots: Hotspot[];
  shelters: ShelterMarker[];
}

export interface SavedReplay {
  night: string;
  runId: string;
  tag: Tag;
  savedAt: string | null;
}

// Plain words for each step in the replay log.
export function stepWords(e: Pick<ReplayEvent, "step" | "reason" | "revisit">): string {
  switch (e.step) {
    case "planned":
      return "Planned";
    case "approved":
      return "Plan approved";
    case "accepted":
      return "Run accepted";
    case "picked up":
      return "Picked up";
    case "rerouted":
      return "Sent to the next shelter";
    case "not arrived":
      return "Not arrived at the shelter";
    case "bed given":
      return "Bed given, sheltered";
    case "refused":
      return `Refused, ${reasonWord(e.reason).toLowerCase() || "no reason"}`;
    case "medical handoff":
      return "Medical handoff";
    case "revisit queued":
      return e.revisit ? "Revisit stop added" : "Revisit queued";
    case "escalated":
      return "Escalated";
    default:
      return e.step;
  }
}

// Each stop as it stood at one moment of the night. Stops not yet planned
// are left out.
export function stopsAt(stops: ReplayStop[], at: string | null): Stop[] {
  return stops.flatMap((s) => {
    const history = at === null ? [] : s.history.filter((h) => h.at <= at);
    if (history.length === 0) return [];
    const last = [...history].reverse().find((h) => stateAfter(h.step, s.revisit));
    const state = (last ? stateAfter(last.step, s.revisit) : "planned") as StopState;
    return [
      {
        van: s.van,
        stop: s.stop,
        revisit: s.revisit,
        state,
        people: s.people,
        lat: s.lat,
        lng: s.lng,
        zone: s.zone,
        crew: "",
        shelter: s.shelter
          ? { ...s.shelter, zone: s.zone ?? "", freeBedsTag: "ESTIMATE" as Tag }
          : null,
        refusalReason: [...history].reverse().find((h) => h.reason)?.reason ?? null,
        escalatedBecause: state === "escalated" ? (s.escalatedBecause ?? undefined) : undefined,
        history,
        tag: s.tag,
      } as Stop,
    ];
  });
}

const AFTER: Record<string, string> = {
  planned: "planned",
  approved: "approved",
  accepted: "accepted",
  "picked up": "picked_up",
  rerouted: "picked_up",
  "not arrived": "picked_up",
  "bed given": "sheltered",
  refused: "refused",
  "medical handoff": "medical",
  escalated: "escalated",
};

function stateAfter(step: string, revisit: boolean): string | null {
  if (step === "revisit queued") return revisit ? "accepted" : "revisit_queued";
  return AFTER[step] ?? null;
}
