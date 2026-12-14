import { readFile } from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR } from "@/lib/uploads";
import { db } from "@/lib/db";

const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[0-9a-f-]{36}\.(png|jpg|webp)$/.test(file)) return new Response("Not found", { status: 404 });
  const headers = { "Content-Type": MIME[file.split(".")[1]], "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" };
  const row = await db.upload.findUnique({ where: { id: file } });
  if (row) return new Response(new Uint8Array(row.data), { headers });
  // photos saved to disk by older versions (local development)
  try {
    const data = await readFile(path.join(UPLOAD_DIR, file));
    return new Response(new Uint8Array(data), { headers });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
