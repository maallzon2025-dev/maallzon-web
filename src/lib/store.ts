import "server-only";
import { cache } from "react";
import { db } from "./db";
import { currentUser } from "./session";
import { readGuestFavs } from "./cart";
import type { Prisma } from "@/generated/prisma/client";

export const getSettings = cache(async () => {
  // a plain read on every page (one query; the upsert below runs as a 5-statement transaction)
  const row = await db.storeSettings.findUnique({ where: { id: 1 } });
  if (row) return row;
  // empty database: create the single settings row; upsert so two first requests can't collide
  return db.storeSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
});

export const menuCategories = cache(async () =>
  db.category.findMany({ where: { visible: true }, orderBy: { sortOrder: "asc" } }),
);

/** One category by its address; cached per request, so a layout and its page share the query. */
export const categoryBySlug = cache(async (slug: string) => db.category.findUnique({ where: { slug } }));

export const favoriteIds = cache(async (): Promise<string[]> => {
  const user = await currentUser();
  if (user) {
    const rows = await db.favorite.findMany({ where: { userId: user.id }, select: { productId: true } });
    return rows.map((r) => r.productId);
  }
  return readGuestFavs();
});

/** Products customers may see: active, and in stock unless "hide when out of stock" is off. */
export const visibleProducts: Prisma.ProductWhereInput = {
  status: "ACTIVE",
  category: { visible: true },
  OR: [{ stock: { gt: 0 } }, { hideWhenOut: false }],
};

export const cardSelect = {
  id: true, slug: true, name: true, priceCents: true, oldPriceCents: true, rating: true, badge: true,
  tint: true, image: true, stock: true, category: { select: { name: true, slug: true } },
  _count: { select: { variants: true, reviews: { where: { approved: true } } } },
} satisfies Prisma.ProductSelect;

export type CardProduct = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

/** Same list with sold-out products moved to the end (order is otherwise kept). */
export function soldOutLast<T extends { stock: number }>(list: T[]): T[] {
  return [...list.filter((p) => p.stock > 0), ...list.filter((p) => p.stock <= 0)];
}
