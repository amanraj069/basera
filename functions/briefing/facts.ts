// The facts one van's briefing may use. Code builds them from the table and
// every number in a briefing must come from here.

export type Severity = "mild" | "cold" | "severe";

export interface BriefingStop {
  stop: number;
  people: number;
  shelter: { name: string; driveMinutes: number } | null;
}

export interface BriefingFacts {
  night: string;
  van: number;
  severity: Severity;
  minC: number | null;
  revisits: boolean;
  stops: BriefingStop[];
}

export const totalPeople = (f: BriefingFacts) => f.stops.reduce((n, s) => n + s.people, 0);

// The 2 AM revisit and the 112 helpline are fixed parts of the run.
export const REVISIT_HOUR = 2;
export const HELPLINE = 112;
