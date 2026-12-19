import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { baseOptionName } from "./options";
import { db } from "./db";

export type CartLine = { p: string; v?: string; q: number };

const CART = "mz_cart";
const FAV = "mz_fav";
const PROMO = "mz_promo";
const YEAR = 60 * 60 * 24 * 365;

const enc = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
const dec = (raw?: string): unknown => {
  if (!raw) return [];
  try {
    return JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
  } catch {
    return [];
  }
};

const opts = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: YEAR, secure: process.env.NODE_ENV === "production" };

export async function readCart(): Promise<CartLine[]> {
  try {
    const parsed = dec((await cookies()).get(CART)?.value);
    if (!Array.isArray(parsed)) return [];
    return (parsed as CartLine[])
      .filter((l) => l && typeof l.p === "string" && Number.isInteger(l.q) && l.q > 0)
      .slice(0, 50);
  } catch {
    return [];
  }
}

export async function writeCart(lines: CartLine[]) {
  (await cookies()).set(CART, enc(lines.filter((l) => l.q > 0)), opts);
}

export async function readPromo() {
  return (await cookies()).get(PROMO)?.value ?? null;
}
export async function writePromo(code: string | null) {
  const c = await cookies();
  if (code) c.set(PROMO, code, opts);
  else c.delete(PROMO);
}

export async function readGuestFavs(): Promise<string[]> {
  try {
    const v = dec((await cookies()).get(FAV)?.value);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 200) : [];
  } catch {
    return [];
  }
}
export async function writeGuestFavs(ids: string[]) {
  (await cookies()).set(FAV, enc(ids), opts);
}
export async function clearGuestFavs() {
  (await cookies()).delete(FAV);
}

/** A "Single can" pack is the product itself: it uses the product's price, stock and cart line. */
export const isSingleCan = (v?: { name: string } | null) => !!v && v.name.trim().toLowerCase() === "single can";

/**
 * Cart lines joined with live product data and prices from the database.
 * Quantities are capped at the current stock; `requested` keeps what the shopper asked for, and
 * `gone` lists lines that can't be bought any more (hidden, deleted or sold out).
 */
export const cartDetails = cache(async () => {
  const lines = await readCart();
  if (!lines.length) return { items: [], gone: [], count: 0, subtotal: 0, savings: 0 };
  const products = await db.product.findMany({
    where: { id: { in: lines.map((l) => l.p) } },
    include: { variants: true, category: true },
  });
  const gone: { key: string; name: string }[] = [];
  const merged = new Map<string, NonNullable<ReturnType<typeof build>>>();
  function build(l: CartLine) {
    const product = products.find((p) => p.id === l.p && p.status === "ACTIVE");
    if (!product) return null;
    const found = l.v ? product.variants.find((v) => v.id === l.v && v.group === "Pack") : undefined;
    const variant = found && !isSingleCan(found) ? found : undefined;
    // the product itself is one of the options: its name says which ("T-shirt · Black"), also in the order
    const named = variant ? product : { ...product, name: baseOptionName(product) };
    const unit = variant ? variant.priceCents : product.priceCents;
    const stock = variant ? variant.stock : product.stock;
    return { key: `${l.p}:${variant?.id ?? ""}`, product: named, variant, unit, stock, requested: l.q };
  }
  for (const l of lines) {
    const b = build(l);
    if (!b) {
      const name = products.find((p) => p.id === l.p)?.name;
      if (name) gone.push({ key: `${l.p}:${l.v ?? ""}`, name });
      continue;
    }
    const prev = merged.get(b.key);
    if (prev) prev.requested += b.requested;
    else merged.set(b.key, b);
  }
  const items = [...merged.values()]
    .map((b) => {
      const qty = Math.min(b.requested, Math.max(b.stock, 0), 99);
      return { ...b, qty, total: b.unit * qty };
    })
    .filter((i) => {
      if (i.qty > 0) return true;
      gone.push({ key: i.key, name: i.product.name + (i.variant ? ` · ${i.variant.name}` : "") });
      return false;
    });
  const subtotal = items.reduce((s, i) => s + i.total, 0);
  const savings = items.reduce(
    (s, i) => s + (!i.variant && i.product.oldPriceCents ? (i.product.oldPriceCents - i.unit) * i.qty : 0),
    0,
  );
  return { items, gone, count: items.reduce((s, i) => s + i.qty, 0), subtotal, savings };
});
