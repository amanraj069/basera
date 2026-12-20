// Shrinks a picked photo in the browser before it is sent, so a phone camera
// file of several megabytes goes up as a small JPEG. Drawing it on a canvas
// also drops the camera data, such as where and when it was taken.

const MAX_SIDE = 1280;
// The server refuses anything larger than this.
const MAX_BYTES = 600_000;

export interface Shrunk {
  // For the preview on the page.
  dataUrl: string;
  // What is sent with the report.
  base64: string;
}

async function draw(file: File, side: number, quality: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/jpeg", quality),
  );
}

const asDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

// Throws when the file is not a picture the browser can read.
export async function shrinkPhoto(file: File): Promise<Shrunk> {
  let blob = await draw(file, MAX_SIDE, 0.8);
  // A very detailed picture gets one smaller, rougher try.
  if (blob.size > MAX_BYTES) blob = await draw(file, 960, 0.6);
  if (blob.size > MAX_BYTES) throw new Error("too large");
  const dataUrl = await asDataUrl(blob);
  return { dataUrl, base64: dataUrl.slice(dataUrl.indexOf(",") + 1) };
}
