import "server-only";
import { cache } from "react";
import { db } from "./db";
import { currentUser } from "./session";
import { readGuestFavs } from "./cart";
import type { Prisma } from "@/generated/prisma/client";

export const getSettings = cache(async () => {
  // upsert (not find+create) so concurrent first requests cannot collide on the single settings row
  return db.storeSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
});

export const menuCategories = cache(async () =>
  db.category.findMany({ where: { visible: true }, orderBy: { sortOrder: "asc" } }),
);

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
  _count: { select: { variants: true } },
} satisfies Prisma.ProductSelect;

export type CardProduct = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;
