// Shared words for the night workflow: stop states, refusal reasons,
// decisions and timeouts. The state machine, the worker, the decision API
// and the screens all use these.

export const REFUSAL_REASONS = ["theft_fear", "family", "hygiene", "belongings", "other"] as const;
export type RefusalReason = (typeof REFUSAL_REASONS)[number];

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

// A stop in one of these states is finished.
export const FINAL_STATES: StopState[] = ["sheltered", "refused", "medical", "escalated"];

export type AwaitKind = "approval" | "accept" | "atstop" | "confirm";

export type Decision =
  | { kind: "approval"; outcome: "approved" }
  | { kind: "accept"; outcome: "accepted" }
  | { kind: "atstop"; outcome: "picked_up" }
  | { kind: "atstop"; outcome: "refused"; reason: RefusalReason }
  | { kind: "atstop"; outcome: "medical" }
  | { kind: "confirm"; outcome: "bed_given" }
  | { kind: "confirm"; outcome: "not_arrived" };

export interface Timeouts {
  approval: number;
  accept: number;
  atStop: number;
  confirm: number;
  // Demo mode waits this many seconds instead of waiting for 02:00.
  revisitWait: number;
}

// Seconds.
// The crew has 2 minutes to accept a run, then it goes to the backup crew.
export const TIMEOUTS: Timeouts = {
  approval: 20 * 60,
  accept: 2 * 60,
  atStop: 30 * 60,
  confirm: 45 * 60,
  revisitWait: 0,
};

export const DEMO_TIMEOUTS: Timeouts = {
  approval: 30,
  accept: 2 * 60,
  atStop: 30,
  confirm: 45,
  revisitWait: 60,
};

// Shelters a van may try (the first, then one reroute) before the stop escalates.
export const MAX_SHELTER_TRIES = 2;

// The vans that go out each night and the crew account on each.
export const VANS = [
  { van: 1, crew: "crew1" },
  { van: 2, crew: "crew2" },
];

// Which shelter each demo caretaker account looks after. Mori Gate Terminal 2
// and 1 are the shelters nearest Kashmere Gate.
export const CARETAKER_SHELTERS: Record<string, string> = {
  caretaker1: "210",
  caretaker2: "161",
};

// 02:00 IST on the morning after the night date, as an ISO time.
export function revisitAt(night: string): string {
  const d = new Date(`${night}T20:30:00Z`);
  return d.toISOString();
}

// 04:00 IST on the morning after the night date.
export function closeAt(night: string): string {
  return new Date(`${night}T22:30:00Z`).toISOString();
}

// Token keys are readable so a screen can find the wait it answers.
export const awaitKey = {
  approval: (night: string, run: string, attempt: number) => `${night}#${run}#approval#a${attempt}`,
  accept: (night: string, run: string, van: number, attempt: number) =>
    `${night}#${run}#accept#v${van}#a${attempt}`,
  atStop: (night: string, run: string, van: number, stop: number, revisit: boolean) =>
    `${night}#${run}#atstop#v${van}#s${stop}${revisit ? "#revisit" : ""}`,
  confirm: (
    night: string,
    run: string,
    van: number,
    stop: number,
    revisit: boolean,
    tries: number,
  ) => `${night}#${run}#confirm#v${van}#s${stop}${revisit ? "#revisit" : ""}#t${tries}`,
};
