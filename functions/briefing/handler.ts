// The crew briefing, written once a crew accepts its van.
// Code builds the facts. Nova Micro writes a short Hindi briefing from them,
// behind a Bedrock Guardrail. check.ts then tests every number. If the check
// fails, or no model answers, the template briefing is used instead.
// Polly reads the result and the mp3 is kept in S3 next to the public audio.

import { createHash } from "node:crypto";
import { PutObjectCommand, type S3Client } from "@aws-sdk/client-s3";
import { SynthesizeSpeechCommand, type PollyClient } from "@aws-sdk/client-polly";
import { QueryCommand, UpdateCommand, type DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { ChatBedrockConverse } from "@langchain/aws";
import { keys } from "../../shared/keys";
import { allowedNumbers, checkBriefing, foreignWords, scriptProblems } from "./check";
import { totalPeople, type BriefingFacts, type Severity } from "./facts";
import { templateBriefing } from "./template";

export const MODEL = "apac.amazon.nova-micro-v1:0";
const REGION = "ap-south-1";

// Takes the system and user prompts, returns the model's text. A writer that
// is not Nova Micro also says which model wrote it.
export interface Draft {
  text: string;
  model: string;
}
export type Writer = (system: string, user: string) => Promise<string | Draft>;

export interface Deps {
  ddb: Pick<DynamoDBDocumentClient, "send">;
  s3: Pick<S3Client, "send">;
  polly: Pick<PollyClient, "send">;
  bucket: string;
  write: Writer;
  now: () => Date;
}

export interface BriefingInput {
  table: string;
  night: string;
  runId: string;
  van: number;
}

type Item = Record<string, unknown>;

export function factsFrom(meta: Item, vanStops: Item[], van: number): BriefingFacts {
  const coldCheck = meta.coldCheck as { minC?: number } | undefined;
  return {
    night: meta.night as string,
    van,
    severity: ((meta.planSeverity ?? meta.severity) as Severity) ?? "mild",
    minC: typeof coldCheck?.minC === "number" ? coldCheck.minC : null,
    revisits: meta.planRevisits !== false && (meta.planSeverity ?? meta.severity) === "severe",
    stops: vanStops
      .filter((s) => !s.revisit)
      .sort((a, b) => (a.stop as number) - (b.stop as number))
      .map((s) => {
        const sh = s.shelter as { name?: string; driveMinutes?: number } | null;
        return {
          stop: s.stop as number,
          people: s.people as number,
          shelter:
            sh?.name && typeof sh.driveMinutes === "number"
              ? { name: sh.name, driveMinutes: sh.driveMinutes }
              : null,
        };
      }),
  };
}

export function prompts(f: BriefingFacts) {
  const system = [
    "You write a short spoken briefing in Hindi, in Devanagari, for a night shelter van crew in Delhi.",
    "Use only the facts given. Write every number as digits. Do not use number words.",
    "Do not add times, counts, temperatures or places that are not in the facts.",
    "Write 4 to 6 short sentences, calm and plain, under 90 words. No greeting and no lists.",
    "Every word must be in Devanagari script, with no Latin letters at all. Write each shelter name by its sound in Devanagari and keep the digits in it, for example Mori Gate Terminal - 2 becomes मोरी गेट टर्मिनल - 2. Say रैन बसेरा for shelter.",
    f.severity === "severe" && f.revisits
      ? "Say that people who refuse get a blanket and the crew goes back to them at 2 बजे रात."
      : "Say that people who refuse get a blanket and their reason is recorded. Do not mention any return visit.",
    "End by saying a person counts only once the crew drops them at the shelter.",
  ].join(" ");
  const user = JSON.stringify({
    van: f.van,
    severity: f.severity,
    safdarjungMinC: f.minC,
    stopCount: f.stops.length,
    totalPeople: totalPeople(f),
    stops: f.stops,
  });
  return { system, user };
}

// Demo only: swap the first count in the model's text for a wrong one, to
// show the check rejecting it.
export function plantWrongCount(text: string, f: BriefingFacts): string {
  const allowed = allowedNumbers(f);
  let wrong = totalPeople(f) + 7;
  while (allowed.has(wrong)) wrong += 1;
  return text.replace(/[0-9०-९]+/, String(wrong));
}

async function vanItems(deps: Deps, input: BriefingInput) {
  const out = await deps.ddb.send(
    new QueryCommand({
      TableName: input.table,
      KeyConditionExpression: "PK = :pk",
      ExpressionAttributeValues: { ":pk": `NIGHT#${input.night}` },
    }),
  );
  const items = out.Items ?? [];
  const meta = items.find((i) => i.SK === "META") ?? {};
  const stops = items.filter(
    (i) => i.type === "Stop" && i.runId === input.runId && i.van === input.van,
  );
  return { meta, stops };
}

export interface Briefing {
  text: string;
  source: "model" | "template";
  // Why the template was used, in plain words for the crew screen.
  why: string | null;
  problems: string[];
  planted: boolean;
  // Which model wrote the text. Absent when the template was used.
  model?: string;
  tag: "AI WRITTEN" | "SIMULATED" | "LIVE";
  audioKey: string;
  at: string;
}

export async function writeBriefing(deps: Deps, input: BriefingInput): Promise<Briefing> {
  const { meta, stops } = await vanItems(deps, input);
  const facts = factsFrom({ night: input.night, ...meta }, stops, input.van);
  const planted = meta.demo === true && meta.plantWrongCount === true;

  let text: string | null = null;
  let why: string | null = null;
  let problems: string[] = [];
  let model: string | undefined;
  try {
    const { system, user } = prompts(facts);
    const out = await deps.write(system, user);
    model = typeof out === "string" ? MODEL : out.model;
    let drafted = (typeof out === "string" ? out : out.text).trim();
    // One more try when the draft slips into another script. The model is
    // told which words to fix. The second draft goes through every check.
    const slipped = foreignWords(drafted);
    if (slipped.length) {
      const again = await deps.write(
        system,
        `${user}\nYour last draft was: ${drafted}\nIt used these words that are not in Devanagari: ${slipped.join(", ")}. Write the briefing again with every word in Devanagari script and the same numbers.`,
      );
      drafted = (typeof again === "string" ? again : again.text).trim();
    }
    if (planted) drafted = plantWrongCount(drafted, facts);
    const result = checkBriefing(drafted, facts);
    const script = scriptProblems(drafted);
    if (result.ok && script.length === 0) text = drafted;
    else {
      problems = [...result.problems, ...script];
      why = result.ok
        ? "The written briefing was not fully in Hindi script."
        : "The written briefing had a wrong number.";
    }
  } catch (err) {
    problems = [`model did not answer: ${(err as Error).name || "error"}`];
    why = "The writing service did not answer.";
  }

  const source = text ? "model" : "template";
  if (!text) {
    text = templateBriefing(facts);
    // The template goes through the same check. If it ever fails, that is a bug.
    const own = checkBriefing(text, facts);
    if (!own.ok) throw new Error(`template failed its check: ${own.problems.join("; ")}`);
  }

  const hash = createHash("sha256").update(text).digest("hex").slice(0, 12);
  const audioKey = `audio/${input.night}/briefing-van${input.van}-${hash}.mp3`;
  const speech = await deps.polly.send(
    new SynthesizeSpeechCommand({
      Engine: "neural",
      VoiceId: "Kajal",
      LanguageCode: "hi-IN",
      OutputFormat: "mp3",
      Text: text,
    }),
  );
  await deps.s3.send(
    new PutObjectCommand({
      Bucket: deps.bucket,
      Key: audioKey,
      Body: await speech.AudioStream!.transformToByteArray(),
      ContentType: "audio/mpeg",
    }),
  );

  const briefing: Briefing = {
    text,
    source,
    why,
    problems,
    planted,
    ...(source === "model" && model ? { model } : {}),
    tag: source === "model" ? "AI WRITTEN" : meta.demo === true ? "SIMULATED" : "LIVE",
    audioKey,
    at: deps.now().toISOString(),
  };
  await deps.ddb.send(
    new UpdateCommand({
      TableName: input.table,
      Key: keys.van(input.night, input.van),
      UpdateExpression: "SET briefing = :b",
      ExpressionAttributeValues: { ":b": briefing },
    }),
  );
  return briefing;
}

// Nova Micro through the APAC inference profile, with the Guardrail when set.
export function bedrockWriter(guardrail?: { id: string; version: string }): Writer {
  const model = new ChatBedrockConverse({
    model: MODEL,
    region: REGION,
    temperature: 0.2,
    maxTokens: 400,
    ...(guardrail
      ? {
          guardrailConfig: {
            guardrailIdentifier: guardrail.id,
            guardrailVersion: guardrail.version,
          },
        }
      : {}),
  });
  return async (system, user) => {
    const out = await model.invoke([
      ["system", system],
      ["human", user],
    ]);
    if (out.response_metadata?.stopReason === "guardrail_intervened") {
      throw Object.assign(new Error("guardrail blocked the briefing"), {
        name: "GuardrailBlocked",
      });
    }
    return typeof out.content === "string"
      ? out.content
      : out.content.map((c) => ("text" in c ? c.text : "")).join("");
  };
}

// A second writer for when Bedrock refuses calls on the account. It talks to
// any chat completions endpoint, set in .env. Its text gets no special
// treatment: the same number check runs on it before a crew hears it.
export function chatWriter(
  cfg: { url: string; key: string; model: string },
  fetcher: typeof fetch = fetch,
): Writer {
  return async (system, user) => {
    const res = await fetcher(cfg.url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${cfg.key}` },
      body: JSON.stringify({
        model: cfg.model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      // The status goes in the name, which is all that is kept with the briefing.
      throw Object.assign(new Error(`writer answered ${res.status}`), {
        name: `WriterRefused ${res.status}`,
      });
    }
    const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = body.choices?.[0]?.message?.content;
    if (!text) throw Object.assign(new Error("writer sent no text"), { name: "WriterEmpty" });
    return { text, model: cfg.model };
  };
}

// Asks each writer in turn and returns the first answer. If none answers,
// the last error is thrown and the template is used.
export function firstToAnswer(writers: Writer[]): Writer {
  return async (system, user) => {
    let last: unknown = new Error("no writer set");
    for (const write of writers) {
      try {
        return await write(system, user);
      } catch (err) {
        last = err;
      }
    }
    throw last;
  };
}
