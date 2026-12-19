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
        const current = this.items.get(keyOf(item));
        if (
          input.ConditionExpression &&
          !holds(input.ConditionExpression as string, current, attr, values)
        ) {
          throw Object.assign(new Error("condition"), { name: "ConditionalCheckFailedException" });
        }
        this.put(item);
        return {};
      }
      case "UpdateCommand": {
        const key = keyOf(input.Key as Item);
        const current = this.items.get(key);
        if (
          input.ConditionExpression &&
          !holds(input.ConditionExpression as string, current, attr, values)
        ) {
          throw Object.assign(new Error("condition"), { name: "ConditionalCheckFailedException" });
        }
        const item: Item = structuredClone(current) ?? { ...(input.Key as Item) };
        const clauses = splitClauses(input.UpdateExpression as string);
        for (const part of clauses.SET ?? []) {
          const at = part.indexOf("=");
          const name = attr(part.slice(0, at).trim());
          item[name] = evaluate(part.slice(at + 1).trim(), item, attr, values);
        }
        for (const part of clauses.ADD ?? []) {
          const [a, v] = part.trim().split(/\s+/) as [string, string];
          item[attr(a)] = ((item[attr(a)] as number) ?? 0) + (values[v] as number);
        }
        for (const part of clauses.REMOVE ?? []) delete item[attr(part.trim())];
        this.items.set(key, item);
        return { Attributes: structuredClone(item) };
      }
      case "DeleteCommand": {
        const key = keyOf(input.Key as Item);
        if (
          input.ConditionExpression &&
          !holds(input.ConditionExpression as string, this.items.get(key), attr, values)
        ) {
          throw Object.assign(new Error("condition"), { name: "ConditionalCheckFailedException" });
        }
        this.items.delete(key);
        return {};
      }
      case "TransactWriteCommand": {
        // All or nothing: check every condition first, then apply each write.
        const writes = (input.TransactItems as Record<string, Record<string, unknown>>[]).map(
          (t) => {
            const [kind, body] = Object.entries(t)[0]!;
            return { kind, body };
          },
        );
        // Like DynamoDB, say which write failed its check.
        const reasons = writes.map(({ kind, body }) => {
          const key = keyOf((kind === "Put" ? body.Item : body.Key) as Item);
          const n = (body.ExpressionAttributeNames ?? {}) as Record<string, string>;
          const v = (body.ExpressionAttributeValues ?? {}) as Record<string, unknown>;
          const failed =
            body.ConditionExpression &&
            !holds(body.ConditionExpression as string, this.items.get(key), (t) => n[t] ?? t, v);
          return { Code: failed ? "ConditionalCheckFailed" : "None" };
        });
        if (reasons.some((r) => r.Code !== "None")) {
          throw Object.assign(new Error("cancelled"), {
            name: "TransactionCanceledException",
            CancellationReasons: reasons,
          });
        }
        for (const { kind, body } of writes) {
          const rest = { ...body };
          delete rest.ConditionExpression;
          await this.send({ constructor: { name: `${kind}Command` }, input: rest });
        }
        return {};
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
        // Equalities joined by AND, optionally grouped in brackets and joined by OR.
        const groups = ((input.FilterExpression as string) ?? "").split(" OR ").map((g) =>
          g
            .replace(/^\s*\(|\)\s*$/g, "")
            .split(" AND ")
            .filter((c) => c.trim())
            .map((c) => c.split("=").map((s) => s.trim()) as [string, string]),
        );
        const found = this.all().filter((i) =>
          groups.some((conds) => conds.every(([a, v]) => i[attr(a)] === values[v])),
        );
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

// Splits "SET a = :a, b = f(x, :y) REMOVE c" into its clauses, keeping commas
// inside brackets together.
function splitClauses(expr: string): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  const re = /\b(SET|REMOVE|ADD)\b/g;
  const marks = [...expr.matchAll(re)].map((m) => ({ word: m[1]!, at: m.index! }));
  marks.forEach((m, i) => {
    const body = expr.slice(m.at + m.word.length, marks[i + 1]?.at ?? expr.length);
    const parts: string[] = [];
    let depth = 0;
    let cur = "";
    for (const ch of body) {
      if (ch === "(") depth++;
      if (ch === ")") depth--;
      if (ch === "," && depth === 0) {
        parts.push(cur);
        cur = "";
      } else cur += ch;
    }
    if (cur.trim()) parts.push(cur);
    out[m.word] = parts.map((p) => p.trim()).filter(Boolean);
  });
  return out;
}

type Attr = (token: string) => string;

function evaluate(expr: string, item: Item, attr: Attr, values: Record<string, unknown>): unknown {
  expr = expr.trim();
  const call = expr.match(/^(list_append|if_not_exists)\((.*)\)$/);
  if (call) {
    const inner = splitClauses(`SET ${call[2]}`).SET!;
    if (call[1] === "if_not_exists") {
      const v = item[attr(inner[0]!)];
      return v === undefined ? evaluate(inner[1]!, item, attr, values) : v;
    }
    return [
      ...(evaluate(inner[0]!, item, attr, values) as unknown[]),
      ...(evaluate(inner[1]!, item, attr, values) as unknown[]),
    ];
  }
  const math = expr.match(/^(\S+)\s*([+-])\s*(\S+)$/);
  if (math) {
    const a = evaluate(math[1]!, item, attr, values) as number;
    const b = evaluate(math[3]!, item, attr, values) as number;
    return math[2] === "+" ? a + b : a - b;
  }
  if (expr.startsWith(":")) return structuredClone(values[expr]);
  return item[attr(expr)];
}

function holds(
  condition: string,
  item: Item | undefined,
  attr: Attr,
  values: Record<string, unknown>,
): boolean {
  // OR binds looser than AND, as in DynamoDB.
  if (condition.includes(" OR "))
    return condition.split(" OR ").some((part) => holds(part, item, attr, values));
  return condition.split(" AND ").every((c) => {
    c = c.trim();
    const fn = c.match(/^attribute_(not_)?exists\((.+)\)$/);
    if (fn) return (item?.[attr(fn[2]!)] !== undefined) === !fn[1];
    const cmp = c.match(/^(\S+)\s*(>=|<=|<>|=|>|<)\s*(\S+)$/);
    if (!cmp || !item) return false;
    const a = evaluate(cmp[1]!, item, attr, values) as number | string;
    const b = evaluate(cmp[3]!, item, attr, values) as number | string;
    if (a === undefined || b === undefined) return false;
    switch (cmp[2]) {
      case "=":
        return a === b;
      case "<>":
        return a !== b;
      case ">":
        return a > b;
      case ">=":
        return a >= b;
      case "<":
        return a < b;
      default:
        return a <= b;
    }
  });
}
