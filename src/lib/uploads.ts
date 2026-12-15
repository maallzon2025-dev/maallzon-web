import "server-only";
import path from "node:path";
import crypto from "node:crypto";
import { del, list, put } from "@vercel/blob";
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

/* ---------- unused photos ---------- */

// photos younger than this are left alone: a form may be saving them right now
const GRACE_MS = 60 * 60 * 1000;

/** Our own uploads: database photos (/uploads/...) and Vercel Blob files under uploads/. Built-in /products/... images are not. */
function isOwnUpload(url: string) {
  return url.startsWith("/uploads/") || /^https:\/\/[^/]+\.blob\.vercel-storage\.com\/uploads\//.test(url);
}

/** Every image address something still points at: products (main photo and gallery), categories, banners, past orders. */
async function usedImages() {
  const [products, categories, banners, items] = await Promise.all([
    db.product.findMany({ select: { image: true, gallery: true } }),
    db.category.findMany({ select: { image: true } }),
    db.banner.findMany({ select: { image: true } }),
    db.orderItem.findMany({ select: { image: true }, distinct: ["image"] }),
  ]);
  const used = new Set<string>();
  for (const p of products) {
    used.add(p.image);
    try { for (const g of JSON.parse(p.gallery || "[]") as unknown[]) if (typeof g === "string") used.add(g); } catch { /* bad JSON: nothing extra */ }
  }
  for (const c of categories) if (c.image) used.add(c.image);
  for (const b of banners) used.add(b.image);
  for (const i of items) used.add(i.image);
  return used;
}

export type UnusedImage = { url: string; size: number; uploadedAt: string };

/** Uploaded photos that nothing uses any more (older than an hour), with their sizes. */
export async function findUnusedImages(): Promise<UnusedImage[]> {
  const used = await usedImages();
  const cutoff = Date.now() - GRACE_MS;
  const out: UnusedImage[] = [];
  const rows = await db.upload.findMany({ select: { id: true, size: true, createdAt: true } });
  for (const r of rows) {
    const url = `/uploads/${r.id}`;
    if (!used.has(url) && r.createdAt.getTime() < cutoff) out.push({ url, size: r.size, uploadedAt: r.createdAt.toISOString() });
  }
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: "uploads/", cursor, limit: 1000 });
      for (const b of page.blobs) {
        if (!used.has(b.url) && new Date(b.uploadedAt).getTime() < cutoff) out.push({ url: b.url, size: b.size, uploadedAt: new Date(b.uploadedAt).toISOString() });
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  }
  return out.sort((a, b) => a.uploadedAt.localeCompare(b.uploadedAt));
}

/**
 * Deletes the given photos, but only our own uploads that nothing points at any more
 * (checked again here, so a photo that was reused in the meantime stays). Returns how many went.
 */
export async function deleteImagesIfUnused(urls: (string | null | undefined)[]): Promise<number> {
  const mine = [...new Set(urls.filter((u): u is string => !!u && isOwnUpload(u)))];
  if (!mine.length) return 0;
  const used = await usedImages();
  const gone = mine.filter((u) => !used.has(u));
  if (!gone.length) return 0;
  const inDb = gone.filter((u) => u.startsWith("/uploads/")).map((u) => u.slice("/uploads/".length));
  const inBlob = gone.filter((u) => !u.startsWith("/uploads/"));
  try {
    if (inDb.length) await db.upload.deleteMany({ where: { id: { in: inDb } } });
    if (inBlob.length && process.env.BLOB_READ_WRITE_TOKEN) await del(inBlob);
  } catch (e) {
    // a photo left behind only takes space; the save or delete the shop owner did must not fail for it
    console.error("Could not delete unused photos", e);
    return 0;
  }
  return gone.length;
}
