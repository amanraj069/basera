// In memory stand in for the DynamoDB document client, enough for the
// handler tests. Supports the expression shapes the handlers use.

type Item = Record<string, unknown>;
type Cmd = { constructor: { name: string }; input: Record<string, unknown> };

const keyOf = (k: { PK?: unknown; SK?: unknown }) => `${k.PK}|${k.SK}`;

export class FakeTable {
  items = new Map<string, Item>();
  calls: string[] = [];

  put(item: Item) {
    this.items.set(keyOf(item), structuredClone(item));
  }

  get(key: { PK: string; SK: string }): Item | undefined {
    return this.items.get(keyOf(key));
  }

  all(): Item[] {
    return [...this.items.values()];
  }

  async send(cmd: Cmd): Promise<Record<string, unknown>> {
    const name = cmd.constructor.name;
    const input = cmd.input;
    this.calls.push(name);
    const names = (input.ExpressionAttributeNames ?? {}) as Record<string, string>;
    const values = (input.ExpressionAttributeValues ?? {}) as Record<string, unknown>;
    const attr = (token: string) => names[token] ?? token;

    switch (name) {
      case "GetCommand": {
        const item = this.items.get(keyOf(input.Key as Item));
        return { Item: item ? structuredClone(item) : undefined };
      }
      case "PutCommand": {
        const item = input.Item as Item;
        if (
          input.ConditionExpression === "attribute_not_exists(PK)" &&
          this.items.has(keyOf(item))
        ) {
          throw Object.assign(new Error("exists"), { name: "ConditionalCheckFailedException" });
        }
        this.put(item);
        return {};
      }
      case "UpdateCommand": {
        const key = keyOf(input.Key as Item);
        const item: Item = this.items.get(key) ?? { ...(input.Key as Item) };
        const expr = input.UpdateExpression as string;
        const add = expr.match(/ADD (.+?)(?= SET |$)/);
        const set = expr.match(/SET (.+?)(?= ADD |$)/);
        for (const part of add?.[1]?.split(",") ?? []) {
          const [a, v] = part.trim().split(/\s+/) as [string, string];
          item[attr(a)] = ((item[attr(a)] as number) ?? 0) + (values[v] as number);
        }
        for (const part of set?.[1]?.split(",") ?? []) {
          const [a, v] = part.split("=").map((s) => s.trim()) as [string, string];
          item[attr(a)] = values[v];
        }
        this.items.set(key, item);
        return { Attributes: structuredClone(item) };
      }
      case "QueryCommand": {
        const pk = values[":pk"];
        const prefix = Object.entries(values).find(([k]) => k !== ":pk")?.[1] as string;
        const found = this.all().filter(
          (i) => i.PK === pk && (prefix === undefined || String(i.SK).startsWith(prefix)),
        );
        return { Items: found.map((i) => project(i, input.ProjectionExpression as string)) };
      }
      case "ScanCommand": {
        const conds = ((input.FilterExpression as string) ?? "")
          .split(" AND ")
          .filter(Boolean)
          .map((c) => c.split("=").map((s) => s.trim()) as [string, string]);
        const found = this.all().filter((i) => conds.every(([a, v]) => i[attr(a)] === values[v]));
        return { Items: structuredClone(found) };
      }
      case "BatchGetCommand": {
        const req = input.RequestItems as Record<
          string,
          { Keys: Item[]; ProjectionExpression?: string }
        >;
        const responses: Record<string, Item[]> = {};
        for (const [table, { Keys, ProjectionExpression }] of Object.entries(req)) {
          responses[table] = Keys.map((k) => this.items.get(keyOf(k)))
            .filter((i): i is Item => i !== undefined)
            .map((i) => project(i, ProjectionExpression));
        }
        return { Responses: responses };
      }
      default:
        throw new Error(`FakeTable does not support ${name}`);
    }
  }
}

function project(item: Item, expression?: string): Item {
  if (!expression) return structuredClone(item);
  const out: Item = {};
  for (const field of expression.split(",").map((s) => s.trim())) {
    if (field in item) out[field] = structuredClone(item[field]);
  }
  return out;
}
