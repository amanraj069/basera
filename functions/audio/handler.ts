// Audio of tonight's public summary, in the language the visitor picked.
//   GET /audio?origin=kashmere-gate&lang=hi   a short lived link to the mp3 and its text
// Code writes the sentence from the same numbers the page shows. Polly reads
// it with the Kajal voice, which speaks both Hindi and Indian English. The mp3 is kept in S3 under tonight's date, and a
// new one is made only when the numbers change.

import { createHash } from "node:crypto";
import {
  HeadObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { PollyClient, SynthesizeSpeechCommand } from "@aws-sdk/client-polly";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { ORIGINS, type OriginId } from "../../shared/geo";
import { defaultDeps as publicDeps, tonight, type Deps as PublicDeps } from "../public/handler";

const REGION = "ap-south-1";

export interface Deps {
  data: PublicDeps;
  s3: Pick<S3Client, "send">;
  polly: Pick<PollyClient, "send">;
  bucket: string;
  sign: (bucket: string, key: string) => Promise<string>;
}

// The parts of tonight's answer the sentence reads.
export type Lang = "hi" | "en";

export interface Summary {
  origin: { name: string; nameHi: string };
  coldCheck: { minC: number; severity: string } | null;
  freeBedsNear: { total: number | null; tag: string };
  shelters: unknown[];
}

const SEVERITY_HI: Record<string, string> = {
  mild: "आज रात ठंड सामान्य है।",
  cold: "आज रात ठंडी रात है।",
  severe: "आज रात बहुत ठंडी रात है।",
};

const SEVERITY_EN: Record<string, string> = {
  mild: "Tonight is a normal cold night.",
  cold: "Tonight is a cold night.",
  severe: "Tonight is a very cold night.",
};

// The same sentence in English, from the same numbers.
function summaryTextEn(t: Summary): string {
  const parts: string[] = [];
  if (t.coldCheck) {
    parts.push(`The lowest temperature at Safdarjung tonight is ${t.coldCheck.minC} degrees.`);
    parts.push(SEVERITY_EN[t.coldCheck.severity] ?? "");
  }
  const total = t.freeBedsNear.total;
  if (total === null) {
    parts.push(`There is no count of free beds near ${t.origin.name} yet tonight.`);
  } else {
    const word = t.freeBedsNear.tag === "LIVE" ? "" : "about ";
    const beds = total === 1 ? "free bed" : "free beds";
    parts.push(`There are ${word}${total} ${beds} near ${t.origin.name}.`);
    const first = t.shelters[0] as { name: string | null; driveMinutes: number } | undefined;
    if (first?.name) {
      const min = first.driveMinutes === 1 ? "minute" : "minutes";
      parts.push(`The nearest is ${first.name}, ${first.driveMinutes} ${min} by road.`);
    }
  }
  parts.push("If you see someone sleeping outside, report it on Basera.");
  return parts.filter(Boolean).join(" ");
}

// The sentence, built only from numbers already on the page.
export function summaryText(t: Summary, lang: Lang = "hi"): string {
  if (lang === "en") return summaryTextEn(t);
  const parts: string[] = [];
  if (t.coldCheck) {
    parts.push(`सफ़दरजंग में आज रात का न्यूनतम तापमान ${t.coldCheck.minC} डिग्री है।`);
    parts.push(SEVERITY_HI[t.coldCheck.severity] ?? "");
  }
  const total = t.freeBedsNear.total;
  if (total === null) {
    parts.push(`${t.origin.nameHi} के पास आज रात के खाली बिस्तरों की जानकारी अभी नहीं है।`);
  } else {
    const word = t.freeBedsNear.tag === "LIVE" ? "" : "लगभग ";
    parts.push(`${t.origin.nameHi} के पास ${word}${total} खाली बिस्तर हैं।`);
    const first = t.shelters[0] as { name: string | null; driveMinutes: number } | undefined;
    if (first?.name) {
      parts.push(`सबसे पास ${first.name} है, गाड़ी से ${first.driveMinutes} मिनट।`);
    }
  }
  parts.push("किसी को बाहर सोते देखें तो बसेरा पर सूचना दें।");
  return parts.filter(Boolean).join(" ");
}

export function audioKey(night: string, origin: OriginId, text: string, lang: Lang = "hi"): string {
  const hash = createHash("sha256").update(text).digest("hex").slice(0, 12);
  // Hindi keeps the old file name. English gets its own.
  const tail = lang === "hi" ? "" : `-${lang}`;
  return `audio/${night}/${origin}${tail}-${hash}.mp3`;
}

async function exists(s3: Pick<S3Client, "send">, bucket: string, key: string): Promise<boolean> {
  try {
    await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return true;
  } catch (err) {
    const name = (err as { name?: string }).name;
    if (name === "NotFound" || name === "NoSuchKey") return false;
    throw err;
  }
}

export async function audio(deps: Deps, origin: OriginId, lang: Lang = "hi") {
  const t = await tonight(deps.data, origin);
  const text = summaryText(t, lang);
  const key = audioKey(t.night, origin, text, lang);

  if (!(await exists(deps.s3, deps.bucket, key))) {
    const speech = await deps.polly.send(
      new SynthesizeSpeechCommand({
        Engine: "neural",
        VoiceId: "Kajal",
        LanguageCode: lang === "en" ? "en-IN" : "hi-IN",
        OutputFormat: "mp3",
        Text: text,
      }),
    );
    const bytes = await speech.AudioStream!.transformToByteArray();
    await deps.s3.send(
      new PutObjectCommand({
        Bucket: deps.bucket,
        Key: key,
        Body: bytes,
        ContentType: "audio/mpeg",
      }),
    );
  }
  return { night: t.night, lang, text, url: await deps.sign(deps.bucket, key) };
}

export async function route(
  deps: Deps,
  event: { rawPath: string; queryStringParameters?: Record<string, string | undefined> | null },
): Promise<{ statusCode: number; headers: Record<string, string>; body: string }> {
  const origin = (event.queryStringParameters?.origin ?? "kashmere-gate") as OriginId;
  // Anything other than English is read in Hindi, as before.
  const lang: Lang = event.queryStringParameters?.lang === "en" ? "en" : "hi";
  if (event.rawPath.replace(/\/+$/, "") !== "/audio" || !Object.hasOwn(ORIGINS, origin)) {
    return {
      statusCode: 404,
      headers: { "content-type": "application/json" },
      body: '{"error":"not found"}',
    };
  }
  return {
    statusCode: 200,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
    body: JSON.stringify(await audio(deps, origin, lang)),
  };
}

export function defaultDeps(): Deps {
  const bucket = process.env.RAW_BUCKET;
  if (!bucket) throw new Error("Set RAW_BUCKET");
  const s3 = new S3Client({ region: REGION });
  return {
    data: publicDeps(),
    s3,
    polly: new PollyClient({ region: REGION }),
    bucket,
    sign: (b, key) =>
      getSignedUrl(s3, new GetObjectCommand({ Bucket: b, Key: key }), { expiresIn: 3600 }),
  };
}

export const handler = async (event: Parameters<typeof route>[1]) => route(defaultDeps(), event);
