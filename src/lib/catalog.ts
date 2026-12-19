import "server-only";
import { cache } from "react";
import { db } from "./db";
import { cardSelect, visibleProducts } from "./store";
import { AR } from "./i18n/ar";
import type { Prisma } from "@/generated/prisma/client";

export type CatalogParams = {
  q?: string;
  cat?: string;           // category slug (from the route, or the filter on /search)
  min?: string;           // in the shopper's display currency (AED or USD)
  max?: string;
  size?: string | string[];
  sugar?: string | string[]; // "regular" | "zero"
  instock?: string;
  deals?: string;
  sort?: string;          // popular | new | price-asc | price-desc
  page?: string;
  view?: string;
};

// 12 fills whole rows on 2, 3 and 4 columns
export const PAGE_SIZE = 12;

// "Top rated" is left out until real (approved) reviews exist; old ?sort=rating links fall back to popular
export const SORTS = [
  ["popular", "Most popular"],
  ["new", "Newest"],
  ["price-asc", "Price: low to high"],
  ["price-desc", "Price: high to low"],
] as const;

export const SIZE_BUCKETS = [["250", "250 ml"], ["330", "330 ml"], ["500", "473–500 ml"], ["PACK", "Packs (6, 12, 24)"]] as const;

const arr = (v?: string | string[]) => (v == null ? [] : Array.isArray(v) ? v : [v]);

/**
 * Free-text match used by /search, the shop pages and the header suggestions: name, brand, tags and
 * the category name, in English or in its Arabic store name (from the dictionary).
 */
export async function textWhere(raw: string): Promise<Prisma.ProductWhereInput> {
  const q = raw.trim().slice(0, 60);
  const lq = q.toLowerCase();
  const cats = await db.category.findMany({ select: { id: true, name: true } });
  const catIds = cats.filter((c) => c.name.toLowerCase().includes(lq) || (AR[c.name] ?? "").includes(q)).map((c) => c.id);
  return {
    OR: [
      { name: { contains: q, mode: "insensitive" } },
      { brand: { contains: q, mode: "insensitive" } },
      { tags: { contains: lq, mode: "insensitive" } },
      ...(catIds.length ? [{ categoryId: { in: catIds } }] : []),
    ],
  };
}

/** Which drink filters make sense for a listing: the size buckets and sugar kinds its drinks really have. */
export const listingFacets = cache(async (cat?: string) => {
  const rows = await db.product.groupBy({
    by: ["size", "sugarFree"],
    where: { AND: [visibleProducts, { size: { not: "" } }, ...(cat ? [{ category: { slug: cat } }] : [])] },
  });
  const sizes = SIZE_BUCKETS.map(([v]) => v).filter((v) => rows.some((r) => r.size === v));
  const sugar = new Set(rows.map((r) => (r.sugarFree ? "zero" : "regular")));
  return {
    sizes: sizes as string[],
    // a sugar filter only helps when the listing has both kinds
    sugar: sugar.size > 1,
  };
});

export async function searchCatalog(p: CatalogParams, usdRate?: number) {
  const and: Prisma.ProductWhereInput[] = [visibleProducts];
  if (p.cat) and.push({ category: { slug: p.cat } });
  if (p.q?.trim()) and.push(await textWhere(p.q));
  // the price filter is typed in the shopper's currency; prices are stored in AED cents
  const toCents = (v: number) => Math.round(v * 100 * (usdRate ?? 1));
  const min = Number(p.min), max = Number(p.max);
  if (p.min && Number.isFinite(min)) and.push({ priceCents: { gte: toCents(min) } });
  if (p.max && Number.isFinite(max)) and.push({ priceCents: { lte: toCents(max) } });
  const sizes = arr(p.size).filter((s) => SIZE_BUCKETS.some(([v]) => v === s));
  if (sizes.length) and.push({ size: { in: sizes } });
  const sugar = arr(p.sugar);
  // sugar applies to drinks only (snacks have no size), so "Original" doesn't list chips
  if (sugar.length === 1) and.push({ sugarFree: sugar[0] === "zero", size: { not: "" } });
  if (p.instock) and.push({ stock: { gt: 0 } });
  if (p.deals) and.push({ oldPriceCents: { not: null } });

  const primary: Prisma.ProductOrderByWithRelationInput =
    p.sort === "new" ? { createdAt: "desc" }
    : p.sort === "price-asc" ? { priceCents: "asc" }
    : p.sort === "price-desc" ? { priceCents: "desc" }
    : { sold: "desc" };
  // id as tiebreaker keeps the order stable across pages (no repeats or gaps)
  const orderBy: Prisma.ProductOrderByWithRelationInput[] = [primary, { id: "asc" }];

  // in-stock products first, sold-out ones after them (each part keeps the chosen order), across pages
  const inWhere = { AND: [...and, { stock: { gt: 0 } }] };
  const outWhere = { AND: [...and, { stock: { lte: 0 } }] };
  const [inCount, outCount] = await Promise.all([db.product.count({ where: inWhere }), db.product.count({ where: outWhere })]);
  const total = inCount + outCount;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, parseInt(p.page ?? "1") || 1));
  const skip = (page - 1) * PAGE_SIZE;
  const inTake = Math.max(0, Math.min(PAGE_SIZE, inCount - skip));
  const [inStock, soldOut] = await Promise.all([
    inTake > 0 ? db.product.findMany({ where: inWhere, select: cardSelect, orderBy, skip, take: inTake }) : [],
    inTake < PAGE_SIZE && outCount > 0
      ? db.product.findMany({ where: outWhere, select: cardSelect, orderBy, skip: Math.max(0, skip - inCount), take: PAGE_SIZE - inTake })
      : [],
  ]);
  return { total, products: [...inStock, ...soldOut], page, pages };
}

/** Build a URL keeping current filters, with some keys replaced. */
export function withParams(base: string, current: CatalogParams, patch: Record<string, string | string[] | undefined>) {
  const u = new URLSearchParams();
  const merged: Record<string, string | string[] | undefined> = { ...current, ...patch };
  // on /shop/<category> the category is the path; on /search it is a real ?cat= filter
  if (!base.startsWith("/search")) delete merged.cat;
  for (const [k, v] of Object.entries(merged)) {
    if (v == null || v === "") continue;
    for (const x of arr(v)) u.append(k, x);
  }
  const s = u.toString();
  return s ? `${base}?${s}` : base;
}
