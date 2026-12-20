import sharp from "sharp";
import { coverFaces, keepPhoto, NotAPhoto, photoKey, plainJpeg, type PhotoDeps } from "./handler";

// A picture with fine black and white stripes, so a covered area is easy to tell.
async function striped(width = 400, height = 300): Promise<Buffer> {
  const raw = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      raw.fill(x % 2 === 0 ? 255 : 0, (y * width + x) * 3, (y * width + x) * 3 + 3);
  return sharp(raw, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 95 })
    .withExif({ IFD0: { Make: "phone" } })
    .toBuffer();
}

// How much neighbouring pixels differ inside an area. Stripes score high, flat blocks low.
async function contrast(jpeg: Buffer, left: number, top: number, size: number): Promise<number> {
  const px = await sharp(jpeg)
    .extract({ left, top, width: size, height: size })
    .greyscale()
    .raw()
    .toBuffer();
  let sum = 0;
  for (let i = 1; i < px.length; i++) sum += Math.abs(px[i]! - px[i - 1]!);
  return sum / px.length;
}

const FACE = { left: 0.4, top: 0.4, width: 0.2, height: 0.2 };

describe("plainJpeg", () => {
  it("drops the camera data and caps the size", async () => {
    const out = await plainJpeg(await striped(2600, 1300));
    const meta = await sharp(out).metadata();
    expect(meta.format).toBe("jpeg");
    expect(meta.width).toBe(1280);
    expect(meta.exif).toBeUndefined();
  });

  it("refuses bytes that are not a picture", async () => {
    await expect(plainJpeg(Buffer.from("hello"))).rejects.toBeInstanceOf(NotAPhoto);
  });
});

describe("coverFaces", () => {
  it("flattens the face and leaves the rest of the place alone", async () => {
    const jpeg = await plainJpeg(await striped());
    const out = await coverFaces(jpeg, [FACE]);
    // Inside the face box the stripes are gone.
    expect(await contrast(out, 170, 130, 40)).toBeLessThan(10);
    // A corner far from the face still has them.
    expect(await contrast(out, 10, 10, 40)).toBeGreaterThan(60);
  });

  it("returns the picture unchanged when there is no face", async () => {
    const jpeg = await plainJpeg(await striped());
    expect(await coverFaces(jpeg, [])).toBe(jpeg);
  });
});

describe("keepPhoto", () => {
  function deps(faces: PhotoDeps["faces"]) {
    const saved: { Key: string; Body: Buffer }[] = [];
    const d: PhotoDeps = {
      faces,
      bucket: "raw",
      s3: {
        send: async (cmd: { input: { Key: string; Body: Buffer } }) => {
          saved.push(cmd.input);
          return {};
        },
      } as unknown as PhotoDeps["s3"],
    };
    return { d, saved };
  }

  it("saves only the covered copy", async () => {
    const { d, saved } = deps(async () => [FACE]);
    const sent = (await striped()).toString("base64");
    const out = await keepPhoto(d, "2026-12-20", "abc", `data:image/jpeg;base64,${sent}`);
    expect(out).toEqual({ key: photoKey("2026-12-20", "abc"), faces: 1 });
    expect(saved).toHaveLength(1);
    expect(await contrast(saved[0]!.Body, 170, 130, 40)).toBeLessThan(10);
    expect((await sharp(saved[0]!.Body).metadata()).exif).toBeUndefined();
  });

  it("saves nothing when the faces cannot be checked", async () => {
    const { d, saved } = deps(async () => {
      throw new Error("face check is down");
    });
    await expect(
      keepPhoto(d, "2026-12-20", "abc", (await striped()).toString("base64")),
    ).rejects.toThrow("face check is down");
    expect(saved).toHaveLength(0);
  });

  it("refuses a file over the limit", async () => {
    const { d, saved } = deps(async () => []);
    const big = Buffer.alloc(700_000, 1).toString("base64");
    await expect(keepPhoto(d, "2026-12-20", "abc", big)).rejects.toBeInstanceOf(NotAPhoto);
    expect(saved).toHaveLength(0);
  });
});
