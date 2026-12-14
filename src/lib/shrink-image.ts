// Browser-side: makes photos small enough to send to the server (the upload limit is a few MB,
// while phone photos are often 3–10 MB). Big photos are scaled down to MAX_SIDE and re-encoded.

const MAX_SIDE = 1600;
const KEEP_UNDER = 600 * 1024; // small PNG/JPG/WebP files are sent as they are
const TARGET = 1.5 * 1024 * 1024;
const OK_TYPES = ["image/png", "image/jpeg", "image/webp"];

export const UNREADABLE = "This photo can't be read. Please use a JPG, PNG or WebP photo.";

async function decode(file: File): Promise<{ img: CanvasImageSource; w: number; h: number }> {
  try {
    const bmp = await createImageBitmap(file);
    return { img: bmp, w: bmp.width, h: bmp.height };
  } catch {
    // older Safari: fall back to an <img>
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return { img, w: img.naturalWidth, h: img.naturalHeight };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((res) => canvas.toBlob(res, type, quality));
}

/** Returns a PNG/JPG/WebP file no bigger than about 1.5 MB. Throws UNREADABLE if the browser can't open it. */
export async function shrinkImage(file: File): Promise<File> {
  if (OK_TYPES.includes(file.type) && file.size <= KEEP_UNDER) return file;
  let src;
  try {
    src = await decode(file);
  } catch {
    throw new Error(UNREADABLE);
  }
  const base = file.name.replace(/\.[^.]+$/, "") || "photo";
  let side = MAX_SIDE;
  for (let attempt = 0; attempt < 4; attempt++) {
    const scale = Math.min(1, side / Math.max(src.w, src.h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(src.w * scale));
    canvas.height = Math.max(1, Math.round(src.h * scale));
    canvas.getContext("2d")!.drawImage(src.img, 0, 0, canvas.width, canvas.height);
    // WebP keeps transparency and is small; browsers that can't write WebP give PNG back
    let blob = await toBlob(canvas, "image/webp", 0.86);
    if (blob && blob.type !== "image/webp") {
      blob = file.type === "image/png" ? await toBlob(canvas, "image/png") : await toBlob(canvas, "image/jpeg", 0.86);
    }
    if (!blob) throw new Error(UNREADABLE);
    if (blob.size <= TARGET || attempt === 3) {
      const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
      return new File([blob], `${base}.${ext}`, { type: blob.type });
    }
    side = Math.round(side * 0.75);
  }
  return file;
}

/** Returns a copy of the form data with every image file shrunk and empty file inputs left out. */
export async function shrinkFormImages(fd: FormData): Promise<FormData> {
  const out = new FormData();
  for (const [key, value] of fd.entries()) {
    if (typeof value !== "string" && value.size > 0 && value.type.startsWith("image/")) out.append(key, await shrinkImage(value));
    else if (typeof value !== "string" && value.size === 0) continue; // empty file input
    else out.append(key, value);
  }
  return out;
}
