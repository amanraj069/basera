// Where each van is tonight, worked out from its stops' steps. There is no
// GPS: a van sits at its start shelter until its first answer, at a stop
// once the crew answers there, and at the shelter after the drop.

import type { Words } from "./lang";
import { stopLabel, type ShelterMarker, type Stop, type Van } from "./night";

export type LegStatus = "done" | "now" | "next" | "skipped";

export interface Leg {
  kind: "start" | "stop" | "shelter";
  key: string;
  name: string;
  // [lng, lat] when known. Stops are at their rounded spot.
  at: [number, number] | null;
  time: string | null;
  status: LegStatus;
  stop?: Stop;
}

const when = (s: Stop, ...steps: string[]) =>
  s.history?.find((h) => steps.includes(h.step))?.at ?? null;
const pickedUp = (s: Stop) => when(s, "picked up") !== null;

// The stop is behind the van once the crew answered there.
const stopDone = (s: Stop) =>
  ["picked_up", "sheltered", "refused", "medical", "revisit_queued"].includes(s.state) ||
  (s.state === "escalated" && pickedUp(s));

// The stops of one van in driving order, revisits left out.
export function vanStops(van: number, stops: Stop[]) {
  return stops.filter((s) => s.van === van && !s.revisit).sort((a, b) => a.stop - b.stop);
}

export function vanLegs(van: Van, stops: Stop[], shelters: ShelterMarker[]): Leg[] {
  const byCode = new Map(shelters.map((s) => [s.code, s]));
  const base = van.route?.base ? byCode.get(van.route.base.code) : undefined;
  const legs: Leg[] = [
    {
      kind: "start",
      key: `start-${van.van}`,
      name: van.route?.base.name ?? "",
      at: base ? [base.lng, base.lat] : (van.route?.line[0] ?? null),
      time: null,
      status: "done",
    },
  ];
  for (const s of vanStops(van.van, stops)) {
    legs.push({
      kind: "stop",
      key: stopLabel(s),
      name: stopLabel(s),
      at: [s.lng, s.lat],
      time: when(s, "picked up", "refused", "medical handoff", "medical"),
      status: stopDone(s) ? "done" : s.state === "escalated" ? "skipped" : "next",
      stop: s,
    });
    if (!s.shelter) continue;
    const bed = byCode.get(s.shelter.code);
    const gone = ["refused", "medical"].includes(s.state) || s.state === "escalated";
    legs.push({
      kind: "shelter",
      key: `${stopLabel(s)}-shelter`,
      name: s.shelter.name,
      at: bed ? [bed.lng, bed.lat] : null,
      time: when(s, "dropped at shelter", "bed given"),
      status: s.state === "sheltered" ? "done" : gone ? "skipped" : "next",
      stop: s,
    });
  }
  // The first leg still ahead is where the van is going, once it is moving.
  const moving =
    van.state === "accepted" || legs.some((l) => l.kind !== "start" && l.status === "done");
  const ahead = legs.find((l) => l.status === "next");
  if (moving && ahead) ahead.status = "now";
  return legs;
}

// The last place the van reached.
export function vanAt(legs: Leg[]): [number, number] | null {
  return legs.filter((l) => l.status === "done" && l.at).at(-1)?.at ?? null;
}

export type VanPhase = "accept" | "unaccepted" | "ready" | "to_stop" | "to_shelter" | "done";

// What the van is doing now, in a few words.
export function vanNow(van: Van, legs: Leg[]): { phase: VanPhase; words: Words } {
  if (van.awaitKind === "accept")
    return {
      phase: "accept",
      words: { en: "Waiting for the crew to accept", hi: "क्रू के स्वीकार करने का इंतज़ार" },
    };
  const stopsOnly = legs.filter((l) => l.kind === "stop");
  if (
    van.state !== "accepted" &&
    stopsOnly.length > 0 &&
    stopsOnly.every((l) => l.status === "skipped")
  )
    return {
      phase: "unaccepted",
      words: { en: "No crew took the run", hi: "किसी क्रू ने रन नहीं लिया" },
    };
  const now = legs.find((l) => l.status === "now");
  if (!now) {
    const started = legs.some((l) => l.kind !== "start" && l.status === "done");
    return started
      ? { phase: "done", words: { en: "Run finished", hi: "रन पूरा हुआ" } }
      : { phase: "ready", words: { en: "Waiting to start", hi: "शुरू होने का इंतज़ार" } };
  }
  if (now.kind === "stop")
    return {
      phase: "to_stop",
      words: { en: `Going to stop ${now.name}`, hi: `स्टॉप ${now.name} की ओर` },
    };
  const n = now.stop?.people ?? 0;
  return {
    phase: "to_shelter",
    words: {
      en: `Taking ${n} ${n === 1 ? "person" : "people"} to ${now.name}`,
      hi: `${n} ${n === 1 ? "व्यक्ति" : "लोग"} ${now.name} ले जा रहे हैं`,
    },
  };
}
