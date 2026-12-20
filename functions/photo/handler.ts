// The optional photo of the spot on a report.
// The photo helps the crew find the place. It is never a picture of a person:
// Rekognition finds every face, code covers each one, and only the covered
// copy is saved. If the faces cannot be checked, no photo is saved at all.
// The copy has no camera data, lives under photos/ in the raw bucket and is
// removed by the bucket's expiry rule. Only the assigned crew gets a link.

import { PutObjectCommand, type S3Client } from "@aws-sdk/client-s3";
import { DetectFacesCommand, RekognitionClient } from "@aws-sdk/client-rekognition";
import sharp from "sharp";

const REGION = "ap-south-1";

// What the page may send, after it has made the picture smaller.
export const MAX_PHOTO_BYTES = 600_000;
// The longest side of the saved copy, in pixels.
const MAX_SIDE = 1280;
// How much wider than the face the cover is, on each side.
const PAD = 0.35;

// A face, as fractions of the picture's width and height.
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface PhotoDeps {
  faces: (jpeg: Buffer) => Promise<Box[]>;
  s3: Pick<S3Client, "send">;
  bucket: string;
}

export class NotAPhoto extends Error {}

export const photoKey = (night: string, id: string) => `photos/${night}/${id}.jpg`;

// Turns whatever was sent into a plain JPEG: upright, at most 1280 pixels on
// the long side, and with the camera data (place, time, phone model) dropped.
export async function plainJpeg(bytes: Buffer): Promise<Buffer> {
  try {
    return await sharp(bytes, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toBuffer();
  } catch {
    throw new NotAPhoto("not a photo");
  }
}

// Covers each face with large flat blocks, so it cannot be sharpened back.
export async function coverFaces(jpeg: Buffer, boxes: Box[]): Promise<Buffer> {
  if (boxes.length === 0) return jpeg;
  const meta = await sharp(jpeg).metadata();
  const W = meta.width!;
  const H = meta.height!;
  const covers = [];
  for (const b of boxes) {
    const left = Math.max(0, Math.floor((b.left - b.width * PAD) * W));
    const top = Math.max(0, Math.floor((b.top - b.height * PAD) * H));
    const right = Math.min(W, Math.ceil((b.left + b.width * (1 + PAD)) * W));
    const bottom = Math.min(H, Math.ceil((b.top + b.height * (1 + PAD)) * H));
    const width = right - left;
    const height = bottom - top;
    if (width < 1 || height < 1) continue;
    // Shrink the face to a 6 block grid, then stretch it back without smoothing.
    const tiny = await sharp(jpeg)
      .extract({ left, top, width, height })
      .resize(6, 6, { fit: "fill" })
      .png()
      .toBuffer();
    const blocks = await sharp(tiny)
      .resize(width, height, { fit: "fill", kernel: "nearest" })
      .toBuffer();
    covers.push({ input: blocks, left, top });
  }
  return sharp(jpeg).composite(covers).jpeg({ quality: 80 }).toBuffer();
}

// Saves the covered copy and says where it is. Throws NotAPhoto for bytes
// that are not a picture, and lets a failed face check stop the save.
export async function keepPhoto(
  deps: PhotoDeps,
  night: string,
  id: string,
  base64: string,
): Promise<{ key: string; faces: number }> {
  const raw = Buffer.from(base64.replace(/^data:image\/\w+;base64,/, ""), "base64");
  if (raw.length === 0 || raw.length > MAX_PHOTO_BYTES) throw new NotAPhoto("too large");
  const jpeg = await plainJpeg(raw);
  const boxes = await deps.faces(jpeg);
  const covered = await coverFaces(jpeg, boxes);
  const key = photoKey(night, id);
  await deps.s3.send(
    new PutObjectCommand({
      Bucket: deps.bucket,
      Key: key,
      Body: covered,
      ContentType: "image/jpeg",
    }),
  );
  return { key, faces: boxes.length };
}

export function rekognitionFaces(client: Pick<RekognitionClient, "send">) {
  return async (jpeg: Buffer): Promise<Box[]> => {
    const out = await client.send(new DetectFacesCommand({ Image: { Bytes: jpeg } }));
    return (out.FaceDetails ?? [])
      .map((f) => f.BoundingBox)
      .filter((b) => b !== undefined)
      .map((b) => ({
        left: b.Left ?? 0,
        top: b.Top ?? 0,
        width: b.Width ?? 0,
        height: b.Height ?? 0,
      }));
  };
}

export function defaultDeps(s3: Pick<S3Client, "send">, bucket: string): PhotoDeps {
  return { faces: rekognitionFaces(new RekognitionClient({ region: REGION })), s3, bucket };
}
