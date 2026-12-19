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
  db.category.findMany({
    where: { visible: true }, orderBy: { sortOrder: "asc" },
    // a product photo stands in for a missing category picture
    include: { products: { where: { status: "ACTIVE" }, orderBy: { sold: "desc" }, take: 1, select: { image: true } } },
  }),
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

const optionInStock: Prisma.VariantWhereInput = { group: "Pack", stock: { gt: 0 }, NOT: { name: { equals: "Single can", mode: "insensitive" } } };

/** Products customers may see: active, and in stock unless "hide when out of stock" is off. */
export const visibleProducts: Prisma.ProductWhereInput = {
  status: "ACTIVE",
  category: { visible: true },
  OR: [{ stock: { gt: 0 } }, { hideWhenOut: false }, { variants: { some: optionInStock } }],
};

/** Something of it can be bought: the product itself or one of its options. */
export const inStock: Prisma.ProductWhereInput = { OR: [{ stock: { gt: 0 } }, { variants: { some: optionInStock } }] };

export const cardSelect = {
  id: true, slug: true, name: true, priceCents: true, oldPriceCents: true, rating: true, badge: true,
  tint: true, image: true, stock: true, category: { select: { name: true, slug: true } },
  // one option that can be bought, for products whose own stock is 0
  variants: { where: optionInStock, select: { id: true, priceCents: true }, orderBy: { priceCents: "asc" }, take: 1 },
  _count: { select: { reviews: { where: { approved: true } } } },
} satisfies Prisma.ProductSelect;

export type CardProduct = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

/** The price on a card: the product's own, or the cheapest option's when only options are left. */
export const cardPrice = (p: CardProduct) => (p.stock <= 0 && p.variants[0]?.priceCents) || p.priceCents;

/** Same list with sold-out products moved to the end (order is otherwise kept). */
export function soldOutLast<T extends { stock: number; variants: unknown[] }>(list: T[]): T[] {
  const can = (p: T) => p.stock > 0 || p.variants.length > 0;
  return [...list.filter(can), ...list.filter((p) => !can(p))];
}

export type Delivery = { feeCents: number; freeOverCents: number | null; time: string; name: string };

/**
 * The one delivery rate the shop charges (checkout has no delivery-method step):
 * fee and time come from the first enabled door-delivery zone in Admin → Settings,
 * the free-delivery threshold from Settings → "Free delivery for orders over" (0 or empty = no free delivery).
 * Every page that mentions delivery (header bar, cart, product, FAQ, checkout, order) must use this.
 */
export const getDelivery = cache(async (): Promise<Delivery> => {
  const [s, zone] = await Promise.all([
    getSettings(),
    db.deliveryZone.findFirst({ where: { enabled: true, isPickup: false }, orderBy: { sortOrder: "asc" } }),
  ]);
  return {
    feeCents: zone?.feeCents ?? 0,
    freeOverCents: s.freeDeliveryOver > 0 ? s.freeDeliveryOver : null,
    time: zone?.time?.trim() ?? "",
    name: zone?.name ?? "Delivery",
  };
});
