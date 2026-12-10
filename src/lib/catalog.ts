import "server-only";
import { db } from "./db";
import { cardSelect, visibleProducts } from "./store";
import type { Prisma } from "@/generated/prisma/client";

export type CatalogParams = {
  q?: string;
  cat?: string;           // category slug (from the route or the filter)
  min?: string;
  max?: string;
  size?: string | string[];
  sugar?: string | string[]; // "regular" | "zero"
  instock?: string;
  deals?: string;
  sort?: string;          // popular | new | price-asc | price-desc | rating
  page?: string;
  view?: string;
};

export const PAGE_SIZE = 9;

export const SORTS = [
  ["popular", "Most popular"],
  ["new", "Newest"],
  ["price-asc", "Price: low to high"],
  ["price-desc", "Price: high to low"],
  ["rating", "Top rated"],
] as const;

const arr = (v?: string | string[]) => (v == null ? [] : Array.isArray(v) ? v : [v]);

export async function searchCatalog(p: CatalogParams) {
  const and: Prisma.ProductWhereInput[] = [visibleProducts];
  if (p.cat) and.push({ category: { slug: p.cat } });
  if (p.q) {
    const q = p.q.trim().slice(0, 60);
    and.push({ OR: [{ name: { contains: q, mode: "insensitive" } }, { brand: { contains: q, mode: "insensitive" } }, { tags: { contains: q.toLowerCase(), mode: "insensitive" } }, { category: { name: { contains: q, mode: "insensitive" } } }] });
  }
  const min = Number(p.min), max = Number(p.max);
  if (p.min && Number.isFinite(min)) and.push({ priceCents: { gte: Math.round(min * 100) } });
  if (p.max && Number.isFinite(max)) and.push({ priceCents: { lte: Math.round(max * 100) } });
  const sizes = arr(p.size).filter((s) => ["250", "330", "500", "PACK"].includes(s));
  if (sizes.length) and.push({ size: { in: sizes } });
  const sugar = arr(p.sugar);
  if (sugar.length === 1) and.push({ sugarFree: sugar[0] === "zero" });
  if (p.instock) and.push({ stock: { gt: 0 } });
  if (p.deals) and.push({ oldPriceCents: { not: null } });

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    p.sort === "new" ? { createdAt: "desc" }
    : p.sort === "price-asc" ? { priceCents: "asc" }
    : p.sort === "price-desc" ? { priceCents: "desc" }
    : p.sort === "rating" ? { rating: "desc" }
    : { sold: "desc" };

  const where = { AND: and };
  const page = Math.max(1, parseInt(p.page ?? "1") || 1);
  const [total, products] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({ where, select: cardSelect, orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
  ]);
  return { total, products, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Build a URL keeping current filters, with some keys replaced. */
export function withParams(base: string, current: CatalogParams, patch: Record<string, string | string[] | undefined>) {
  const u = new URLSearchParams();
  const merged: Record<string, string | string[] | undefined> = { ...current, ...patch };
  delete merged.cat;
  for (const [k, v] of Object.entries(merged)) {
    if (v == null || v === "") continue;
    for (const x of arr(v)) u.append(k, x);
  }
  const s = u.toString();
  return s ? `${base}?${s}` : base;
}
