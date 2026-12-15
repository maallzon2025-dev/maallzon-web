import { cache } from "react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";

type Props = { children: React.ReactNode; params: Promise<{ slug: string }> };

// A small lookup by the unique slug. It also runs when a product link is prefetched, so it stays light;
// the page loads everything else under this folder's loading.tsx.
const head = cache(async (slug: string) =>
  db.product.findUnique({ where: { slug }, select: { name: true, status: true, seoTitle: true, seoDesc: true, description: true } }),
);

export async function generateMetadata({ params }: Props) {
  const p = await head((await params).slug);
  if (!p) return {};
  return { title: p.seoTitle || p.name, description: p.seoDesc || p.description.slice(0, 160) };
}

// The check sits here, above loading.tsx: a missing or hidden product answers with a real 404 before the
// skeleton starts streaming (from inside the page the status would already be 200).
export default async function ProductLayout({ children, params }: Props) {
  const p = await head((await params).slug);
  if (!p || p.status !== "ACTIVE") notFound();
  return children;
}
