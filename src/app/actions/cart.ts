"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { cartDetails, isSingleCan, readCart, writeCart, writePromo, readGuestFavs, writeGuestFavs, type CartLine } from "@/lib/cart";
import { toLatinDigits } from "@/lib/format";
import { getMoney } from "@/lib/i18n/server";
import { currentUser } from "@/lib/session";
import { checkPromo } from "@/lib/promo";

export type AddResult =
  | { ok: true; added: number; capped?: boolean }
  | { ok: false; error: string; vars?: Record<string, string | number> };

type Variant = { id: string; group: string; name: string; stock: number };
type ProductWithVariants = { id: string; stock: number; variants: Variant[] };

/** The pack variant a line uses: undefined for the product itself (a "Single can" pack is the product). */
function packOf(product: ProductWithVariants, variantId?: string) {
  const v = variantId ? product.variants.find((x) => x.id === variantId && x.group === "Pack") : undefined;
  return v && !isSingleCan(v) ? v : undefined;
}

/** Adds up to `qty` to the cart lines in place, capped at stock and 99; returns how many were added. */
function addLine(lines: CartLine[], product: ProductWithVariants, variantId: string | undefined, qty: number) {
  const variant = packOf(product, variantId);
  const stock = Math.max(0, variant ? variant.stock : product.stock);
  // older carts may hold a "Single can" variant id for the product line
  const same = (l: CartLine) => l.p === product.id && (packOf(product, l.v)?.id ?? "") === (variant?.id ?? "");
  const line = lines.find(same);
  const have = line?.q ?? 0;
  const want = Math.max(1, Math.floor(qty));
  const next = Math.min(have + want, stock, 99);
  const added = Math.max(0, next - have);
  if (added > 0) {
    if (line) line.q = next;
    else lines.push({ p: product.id, v: variant?.id, q: next });
  }
  return { added, capped: added < want, stock, have };
}

export async function addToCart(productId: string, variantId?: string, qty = 1): Promise<AddResult> {
  const product = await db.product.findFirst({ where: { id: productId, status: "ACTIVE" }, include: { variants: true } });
  if (!product) return { ok: false, error: "This product is not available." };
  const lines = await readCart();
  const r = addLine(lines, product, variantId, qty);
  if (r.stock <= 0) return { ok: false, error: "Out of stock." };
  if (r.added <= 0) {
    return r.have >= 99 && r.stock > 99
      ? { ok: false, error: "You can add up to 99 of one item." }
      : { ok: false, error: "You already have all {n} in your cart.", vars: { n: r.stock } };
  }
  await writeCart(lines);
  revalidatePath("/", "layout");
  return r.capped ? { ok: true, added: r.added, capped: true } : { ok: true, added: r.added };
}

export async function setCartQty(key: string, qty: number) {
  const [p, v = ""] = key.split(":");
  const lines = await readCart();
  const product = await db.product.findUnique({ where: { id: p }, select: { id: true, stock: true, variants: true } });
  // a line matches by its pack (old "Single can" ids count as the product line)
  const norm = (id?: string) => (product ? packOf(product, id)?.id ?? "" : id ?? "");
  const target = product ? norm(v) : v;
  let first = true;
  for (const l of lines) {
    if (l.p !== p || norm(l.v) !== target) continue;
    l.q = first ? Math.max(0, Math.min(99, Math.floor(qty))) : 0;
    first = false;
  }
  // a line that is no longer for sale is removed by its raw key
  if (first) for (const l of lines) if (l.p === p && (l.v ?? "") === v) l.q = 0;
  await writeCart(lines.filter((l) => l.q > 0));
  revalidatePath("/", "layout");
}

export async function removeFromCart(key: string) {
  await setCartQty(key, 0);
}

export type PromoState = { ok: boolean; message: string; code: string; vars?: Record<string, string> } | null;

export async function applyPromo(_: PromoState, form: FormData): Promise<PromoState> {
  const code = toLatinDigits(String(form.get("code") ?? "")).trim().toUpperCase();
  if (!code) {
    await writePromo(null);
    revalidatePath("/", "layout");
    return { ok: true, message: "", code: "" };
  }
  const user = await currentUser();
  const res = await checkPromo(code, { userId: user?.id ?? null, email: user?.email, phone: user?.phone });
  if (!res.ok) return { ok: false, message: res.error, code };
  const cart = await cartDetails();
  if (cart.subtotal < res.promo.minOrderCents) {
    const fmt = await getMoney();
    return { ok: false, message: "This code needs an order of at least {amount}.", code, vars: { amount: fmt(res.promo.minOrderCents) } };
  }
  await writePromo(res.promo.code);
  revalidatePath("/", "layout");
  return { ok: true, message: "Code {code} applied", code: res.promo.code, vars: { code: res.promo.code } };
}

export async function removePromo() {
  await writePromo(null);
  revalidatePath("/", "layout");
}

export async function toggleFavorite(productId: string) {
  const user = await currentUser();
  if (user) {
    const existing = await db.favorite.findUnique({ where: { userId_productId: { userId: user.id, productId } } });
    if (existing) await db.favorite.delete({ where: { userId_productId: { userId: user.id, productId } } });
    else await db.favorite.create({ data: { userId: user.id, productId } });
  } else {
    const ids = await readGuestFavs();
    await writeGuestFavs(ids.includes(productId) ? ids.filter((i) => i !== productId) : [...ids, productId]);
  }
  revalidatePath("/", "layout");
}

/**
 * Adds several products (and pack variants) at once, e.g. Reorder or "Add all to cart".
 * `added` = lines that got at least one unit; `skipped` = lines that are unavailable, sold out or already maxed.
 */
export async function addManyToCart(items: { productId: string; qty: number; variantId?: string }[]) {
  const products = await db.product.findMany({
    where: { id: { in: items.map((i) => i.productId) }, status: "ACTIVE" },
    include: { variants: true },
  });
  const lines = await readCart();
  let added = 0;
  let skipped = 0;
  for (const it of items) {
    const p = products.find((x) => x.id === it.productId);
    // a pack that was deleted since is not swapped for something else
    const missingPack = it.variantId && p && !p.variants.some((v) => v.id === it.variantId && v.group === "Pack");
    if (!p || missingPack || addLine(lines, p, it.variantId, it.qty).added <= 0) skipped++;
    else added++;
  }
  if (added) {
    await writeCart(lines);
    revalidatePath("/", "layout");
  }
  return { added, skipped };
}

export async function addAllFavoritesToCart() {
  const user = await currentUser();
  const ids = user
    ? (await db.favorite.findMany({ where: { userId: user.id } })).map((f) => f.productId)
    : await readGuestFavs();
  return addManyToCart(ids.map((productId) => ({ productId, qty: 1 })));
}

export async function clearCart() {
  await writeCart([]);
  await writePromo(null);
  revalidatePath("/", "layout");
}
