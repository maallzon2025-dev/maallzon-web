import "server-only";
import path from "node:path";
import crypto from "node:crypto";
import { put } from "@vercel/blob";
import { db } from "@/lib/db";

export const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
const MAX = 4 * 1024 * 1024; // the admin shrinks photos before sending, so real uploads are far smaller

/** Saves an uploaded image and returns its public URL, or null if no file was sent. Throws on a bad file. */
export async function saveImage(file: FormDataEntryValue | null): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const ext = TYPES[file.type];
  if (!ext) throw new Error("Images must be PNG, JPG or WebP.");
  if (file.size > MAX) throw new Error("Images must be 4 MB or smaller.");
  const buf = Buffer.from(await file.arrayBuffer());
  // check the file really is the type it claims (magic bytes)
  const sig = buf.subarray(0, 12);
  const ok =
    (ext === "png" && sig[0] === 0x89 && sig[1] === 0x50) ||
    (ext === "jpg" && sig[0] === 0xff && sig[1] === 0xd8) ||
    (ext === "webp" && sig.subarray(0, 4).toString() === "RIFF" && sig.subarray(8, 12).toString() === "WEBP");
  if (!ok) throw new Error("This file is not a valid image.");
  const name = `${crypto.randomUUID()}.${ext}`;
  // Vercel Blob when it is set up; otherwise the database (the disk on Vercel is read-only).
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const blob = await put(`uploads/${name}`, buf, { access: "public", contentType: file.type, addRandomSuffix: false });
      return blob.url;
    } catch (e) {
      console.error("Vercel Blob upload failed, keeping the photo in the database instead", e);
    }
  }
  await db.upload.create({ data: { id: name, mime: file.type, data: buf, size: buf.length } });
  return `/uploads/${name}`;
}
