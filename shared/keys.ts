// Key builders for the single table `basera`. See PLAN.md section 4.

export interface Key {
  PK: string;
  SK: string;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

export const keys = {
  shelter: (code: string): Key => ({ PK: `SHELTER#${code}`, SK: "META" }),
  nightOccupancy: (code: string, date: string): Key => ({
    PK: `SHELTER#${code}`,
    SK: `NIGHT#${date}`,
  }),
  freeBeds: (code: string, date: string): Key => ({ PK: `SHELTER#${code}`, SK: `BEDS#${date}` }),
  nightRun: (date: string): Key => ({ PK: `NIGHT#${date}`, SK: "META" }),
  van: (date: string, van: number): Key => ({ PK: `NIGHT#${date}`, SK: `VAN#${van}` }),
  stop: (date: string, van: number, stop: number): Key => ({
    PK: `NIGHT#${date}`,
    SK: `VAN#${van}#STOP#${pad2(stop)}`,
  }),
  revisit: (date: string, van: number, stop: number): Key => ({
    PK: `NIGHT#${date}`,
    SK: `VAN#${van}#STOP#${pad2(stop)}#REVISIT`,
  }),
  report: (date: string, id: string): Key => ({ PK: `NIGHT#${date}`, SK: `REPORT#${id}` }),
  hotspot: (date: string, zone: string, reason: string): Key => ({
    PK: `NIGHT#${date}`,
    SK: `HOTSPOT#${zone}#${reason}`,
  }),
  token: (key: string): Key => ({ PK: `TOKEN#${key}`, SK: "META" }),
  harvest: (iso: string): Key => ({ PK: "HARVEST", SK: iso }),
  // Which shelter a caretaker account looks after. Holds no name or phone.
  user: (username: string): Key => ({ PK: `USER#${username}`, SK: "META" }),
  // Blanket Run. Points and bundles share one partition, so the board is one query.
  point: (id: string): Key => ({ PK: "BLANKETS", SK: `POINT#${id}` }),
  bundle: (point: string, id: string): Key => ({ PK: "BLANKETS", SK: `BUNDLE#${point}#${id}` }),
  need: (date: string, code: string, item: string): Key => ({
    PK: `BLANKETS#${date}`,
    SK: `NEED#${code}#${item}`,
  }),
  // A donor's private link to the bundle they left. Holds no name or phone.
  track: (code: string): Key => ({ PK: `TRACK#${code}`, SK: "META" }),
  // The one bundle a volunteer holds. Holds no name or phone.
  volunteerRun: (username: string): Key => ({ PK: `VOLUNTEER#${username}`, SK: "RUN" }),
};

// GSI1 lists shelters by zone.
export const gsi1 = {
  shelterInZone: (zone: string, code: string) => ({
    GSI1PK: `ZONE#${zone}`,
    GSI1SK: `SHELTER#${code}`,
  }),
};
