// IMD cold wave rule for the plains, applied to one station on one night.
// Basera says "cold night by the IMD threshold", never that IMD declared one.

export type Severity = "mild" | "cold" | "severe";

export interface ColdReading {
  // Forecast minimum for tonight, in degrees C.
  minC: number;
  // Normal minimum for this date, in degrees C. Null when unknown.
  normalC: number | null;
}

export interface ColdResult {
  severity: Severity;
  // Minimum minus normal, rounded to 0.1. Null when the normal is unknown.
  departure: number | null;
  // Which test decided the level.
  basis: "absolute" | "departure" | "none";
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function coldRule({ minC, normalC }: ColdReading): ColdResult {
  const min = round1(minC);
  const departure = normalC === null ? null : round1(minC - normalC);
  const departureCounts = departure !== null && min <= 10;

  if (min <= 2) return { severity: "severe", departure, basis: "absolute" };
  if (departureCounts && departure < -6.4)
    return { severity: "severe", departure, basis: "departure" };
  if (min <= 4) return { severity: "cold", departure, basis: "absolute" };
  if (departureCounts && departure <= -4.5)
    return { severity: "cold", departure, basis: "departure" };
  return { severity: "mild", departure, basis: "none" };
}

// Only severe nights queue a 2 AM revisit after a refusal.
export function revisitsOn(severity: Severity): boolean {
  return severity === "severe";
}
