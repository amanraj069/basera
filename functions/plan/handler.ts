// BuildPlan: the first step of the night workflow.
// Groups tonight's reports into stops, finds the shelter with free beds that
// is quickest to drive to for each stop, splits the stops between the vans
// and writes the plan. Code decides every shelter and every number here.

import { CalculateRouteMatrixCommand, type GeoRoutesClient } from "@aws-sdk/client-geo-routes";
import {
  PutCommand,
  QueryCommand,
  ScanCommand,
  UpdateCommand,
  type DynamoDBDocumentClient,
} from "@aws-sdk/lib-dynamodb";
import { distanceKm, nightOf, roundPoint, type Point } from "../../shared/geo";
import { keys } from "../../shared/keys";
import {
  closeAt,
  DEMO_TIMEOUTS,
  revisitAt,
  TIMEOUTS,
  VANS,
  type Timeouts,
} from "../../shared/night";
import { revisitsOn, type Severity } from "../../shared/coldRule";

// Reports closer than this to the first report of a stop join that stop.
const CLUSTER_METRES = 300;
// Shelters per stop sent to the route matrix.
const CANDIDATES = 8;
// Other shelters kept per stop for a reroute.
const ALTERNATIVES = 3;

export interface ReportIn extends Point {
  id: string;
  people: number;
}

export interface ShelterIn extends Point {
  code: string;
  name: string;
  zone: string;
  purpose: string | null;
  freeBeds: number | null;
  freeBedsTag: "LIVE" | "ESTIMATE";
}

export interface ShelterChoice {
  code: string;
  name: string;
  zone: string;
  driveMinutes: number;
  freeBedsTag: "LIVE" | "ESTIMATE";
}

export interface PlannedStop {
  van: number;
  stop: number;
  crew: string;
  reportIds: string[];
  people: number;
  centre: Point;
  zone: string | null;
  shelter: ShelterChoice | null;
  alternatives: ShelterChoice[];
}

// Drive seconds from one origin to each destination, null where no route.
export type DriveTimes = (origin: Point, destinations: Point[]) => Promise<(number | null)[]>;

// Reports never say who the person is, so stops go to General shelters.
export const takesReports = (s: Pick<ShelterIn, "purpose">) => s.purpose === "General";

export function clusterReports(reports: ReportIn[]): ReportIn[][] {
  const clusters: ReportIn[][] = [];
  for (const r of [...reports].sort((a, b) => a.id.localeCompare(b.id))) {
    const home = clusters.find((c) => distanceKm(c[0]!, r) * 1000 <= CLUSTER_METRES);
    if (home) home.push(r);
    else clusters.push([r]);
  }
  return clusters;
}

const centreOf = (c: ReportIn[]): Point => ({
  lat: c.reduce((s, r) => s + r.lat, 0) / c.length,
  lng: c.reduce((s, r) => s + r.lng, 0) / c.length,
});

// Splits stops west to east between vans, then orders each van's stops by
// visiting the nearest next stop, starting from the northmost.
export function assignVans<T extends { centre: Point }>(
  stops: T[],
  vans: { van: number; crew: string }[],
): { van: number; crew: string; stops: T[] }[] {
  const byLng = [...stops].sort((a, b) => a.centre.lng - b.centre.lng);
  const size = Math.ceil(byLng.length / vans.length);
  return vans.map((v, i) => {
    const mine = byLng.slice(i * size, (i + 1) * size);
    const ordered: T[] = [];
    let left = [...mine].sort((a, b) => b.centre.lat - a.centre.lat);
    while (left.length > 0) {
      const from = ordered.at(-1)?.centre;
      const next = from
        ? left.reduce((best, s) =>
            distanceKm(from, s.centre) < distanceKm(from, best.centre) ? s : best,
          )
        : left[0]!;
      ordered.push(next);
      left = left.filter((s) => s !== next);
    }
    return { ...v, stops: ordered };
  });
}

export async function planNight(input: {
  reports: ReportIn[];
  shelters: ShelterIn[];
  vans: { van: number; crew: string }[];
  drive: DriveTimes;
}): Promise<PlannedStop[]> {
  const open = input.shelters.filter((s) => takesReports(s) && (s.freeBeds ?? 0) > 0);
  // Beds handed out in this plan, so two stops do not fill the same bed.
  const left = new Map(open.map((s) => [s.code, s.freeBeds ?? 0]));

  const clusters = clusterReports(input.reports).map((c) => ({
    reports: c,
    people: c.reduce((s, r) => s + r.people, 0),
    centre: centreOf(c),
  }));
  const vans = assignVans(clusters, input.vans);

  const planned: PlannedStop[] = [];
  for (const v of vans) {
    let n = 0;
    for (const c of v.stops) {
      n += 1;
      const near = [...open]
        .sort((a, b) => distanceKm(c.centre, a) - distanceKm(c.centre, b))
        .slice(0, CANDIDATES);
      const seconds = near.length > 0 ? await input.drive(c.centre, near) : [];
      const ranked = near
        .map((s, i) => ({ s, sec: seconds[i] ?? null }))
        .filter((x): x is { s: ShelterIn; sec: number } => x.sec !== null)
        .sort((a, b) => a.sec - b.sec);
      const fits = ranked.filter((x) => (left.get(x.s.code) ?? 0) >= c.people);
      const choice = (x: { s: ShelterIn; sec: number }): ShelterChoice => ({
        code: x.s.code,
        name: x.s.name,
        zone: x.s.zone,
        driveMinutes: Math.round(x.sec / 60),
        freeBedsTag: x.s.freeBedsTag,
      });
      const first = fits[0];
      if (first) left.set(first.s.code, (left.get(first.s.code) ?? 0) - c.people);
      planned.push({
        van: v.van,
        stop: n,
        crew: v.crew,
        reportIds: c.reports.map((r) => r.id),
        people: c.people,
        centre: c.centre,
        zone: (first ?? ranked[0])?.s.zone ?? near[0]?.zone ?? null,
        shelter: first ? choice(first) : null,
        alternatives: fits.slice(1, 1 + ALTERNATIVES).map(choice),
      });
    }
  }
  return planned;
}

// ---------- the workflow step ----------

export interface PlanDeps {
  ddb: Pick<DynamoDBDocumentClient, "send">;
  routes: Pick<GeoRoutesClient, "send">;
  now: () => Date;
}

export interface PlanInput {
  table: string;
  runId: string;
  executionArn?: string;
  demo?: boolean;
  // Demo runs may set the night's severity. It is then tagged SIMULATED.
  severity?: Severity;
  night?: string;
  // How many vans go out tonight, 1 or 2. All of them when not set.
  vans?: number;
}

export function routeMatrixDrive(routes: PlanDeps["routes"]): DriveTimes {
  return async (origin, destinations) => {
    const out = await routes.send(
      new CalculateRouteMatrixCommand({
        Origins: [{ Position: [origin.lng, origin.lat] }],
        Destinations: destinations.map((d) => ({ Position: [d.lng, d.lat] })),
        RoutingBoundary: { Unbounded: true },
        TravelMode: "Car",
      }),
    );
    return (out.RouteMatrix?.[0] ?? []).map((cell) =>
      cell.Error === undefined && cell.Duration !== undefined ? cell.Duration : null,
    );
  };
}

async function scanType(deps: PlanDeps, table: string, type: string, extra = "", values = {}) {
  const items: Record<string, unknown>[] = [];
  let start: Record<string, unknown> | undefined;
  do {
    const out = await deps.ddb.send(
      new ScanCommand({
        TableName: table,
        FilterExpression: `#type = :t${extra}`,
        ExpressionAttributeNames: { "#type": "type", ...(extra ? { "#date": "date" } : {}) },
        ExpressionAttributeValues: { ":t": type, ...values },
        ExclusiveStartKey: start,
      }),
    );
    items.push(...(out.Items ?? []));
    start = out.LastEvaluatedKey;
  } while (start);
  return items;
}

export async function buildPlan(deps: PlanDeps, input: PlanInput) {
  const night = input.night ?? nightOf(deps.now());
  const demo = input.demo === true;
  const { table } = input;

  const reportItems = await deps.ddb.send(
    new QueryCommand({
      TableName: table,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :r)",
      ExpressionAttributeValues: { ":pk": `NIGHT#${night}`, ":r": "REPORT#" },
    }),
  );
  // Reports already in an earlier plan tonight are not planned again. A
  // retry of this same run plans its own reports again, so a first try
  // that stopped half way never leaves a report marked with no stop.
  const reports: ReportIn[] = (reportItems.Items ?? [])
    .filter((r) => !r.plannedIn || r.plannedIn === input.runId)
    .map((r) => ({
      id: r.id as string,
      lat: r.exactLat as number,
      lng: r.exactLng as number,
      people: r.people as number,
    }));

  const shelterItems = await scanType(deps, table, "Shelter");
  const bedItems = await scanType(deps, table, "FreeBeds", " AND #date = :d", { ":d": night });
  const beds = new Map(bedItems.map((b) => [b.code as string, b]));
  const shelters: ShelterIn[] = shelterItems
    .filter((s) => typeof s.lat === "number" && typeof s.lng === "number")
    .map((s) => ({
      code: s.code as string,
      name: s.name as string,
      zone: s.zone as string,
      purpose: (s.purpose as string | null) ?? null,
      lat: s.lat as number,
      lng: s.lng as number,
      freeBeds: (beds.get(s.code as string)?.freeBeds as number | null) ?? null,
      freeBedsTag: beds.get(s.code as string)?.tag === "LIVE" ? "LIVE" : "ESTIMATE",
    }));

  const vans = VANS.slice(0, Math.min(Math.max(input.vans ?? VANS.length, 1), VANS.length));
  const stops = await planNight({
    reports,
    shelters,
    vans,
    drive: routeMatrixDrive(deps.routes),
  });

  const run = await deps.ddb.send(
    new QueryCommand({
      TableName: table,
      KeyConditionExpression: "PK = :pk AND SK = :sk",
      ExpressionAttributeValues: { ":pk": `NIGHT#${night}`, ":sk": "META" },
    }),
  );
  const measured = run.Items?.[0]?.severity as Severity | undefined;
  const severity: Severity = input.severity ?? measured ?? "mild";
  const severityTag = input.severity ? "SIMULATED" : measured ? "LIVE" : "ESTIMATE";
  const tag = demo ? "SIMULATED" : "LIVE";
  const at = deps.now().toISOString();

  await deps.ddb.send(
    new UpdateCommand({
      TableName: table,
      Key: keys.nightRun(night),
      UpdateExpression:
        "SET #type = :type, night = :night, runId = :run, executionArn = :arn, demo = :demo, planState = :ps, planSeverity = :sev, planSeverityTag = :sevTag, plannedAt = :at, #open = :open",
      ExpressionAttributeNames: { "#type": "type", "#open": "open" },
      ExpressionAttributeValues: {
        ":type": "NightRun",
        ":night": night,
        ":run": input.runId,
        ":arn": input.executionArn ?? null,
        ":demo": demo,
        ":ps": "awaiting_approval",
        ":sev": severity,
        ":sevTag": severityTag,
        ":at": at,
        ":open": true,
      },
    }),
  );

  for (const v of vans) {
    const mine = stops.filter((s) => s.van === v.van);
    await deps.ddb.send(
      new PutCommand({
        TableName: table,
        Item: {
          ...keys.van(night, v.van),
          type: "Van",
          night,
          runId: input.runId,
          van: v.van,
          crew: v.crew,
          stops: mine.length,
          state: "planned",
          tag,
        },
      }),
    );
  }

  for (const s of stops) {
    await deps.ddb.send(
      new PutCommand({
        TableName: table,
        Item: {
          ...keys.stop(night, s.van, s.stop),
          type: "Stop",
          night,
          runId: input.runId,
          van: s.van,
          stop: s.stop,
          crew: s.crew,
          reportIds: s.reportIds,
          people: s.people,
          // The plan item is read by the officer, so it holds the rounded spot.
          ...roundPoint(s.centre),
          zone: s.zone,
          shelter: s.shelter,
          alternatives: s.alternatives,
          tries: 1,
          state: "planned",
          revisit: false,
          history: [{ at, step: "planned" }],
          tag,
        },
      }),
    );
    for (const id of s.reportIds) {
      await deps.ddb.send(
        new UpdateCommand({
          TableName: table,
          Key: keys.report(night, id),
          UpdateExpression: "SET plannedIn = :run",
          ExpressionAttributeValues: { ":run": input.runId },
        }),
      );
    }
  }

  const timeouts: Timeouts = demo ? DEMO_TIMEOUTS : TIMEOUTS;
  return {
    table,
    night,
    runId: input.runId,
    demo,
    severity,
    revisits: revisitsOn(severity),
    timeouts,
    revisitAt: revisitAt(night),
    closeAt: closeAt(night),
    stopCount: stops.length,
    vans: vans
      .map((v) => ({
        van: v.van,
        crew: v.crew,
        stops: stops
          .filter((s) => s.van === v.van)
          .map((s) => ({ van: s.van, stop: s.stop, revisit: false })),
      }))
      .filter((v) => v.stops.length > 0),
  };
}

export type PlanOutput = Awaited<ReturnType<typeof buildPlan>>;
