"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { readCart, writeCart, writePromo, readGuestFavs, writeGuestFavs } from "@/lib/cart";
import { currentUser } from "@/lib/session";
import { checkPromo } from "@/lib/promo";

export async function addToCart(productId: string, variantId?: string, qty = 1) {
  const product = await db.product.findFirst({ where: { id: productId, status: "ACTIVE" }, include: { variants: true } });
  if (!product) return { ok: false, error: "This product is not available." };
  const variant = variantId ? product.variants.find((v) => v.id === variantId && v.group === "Pack") : undefined;
  const stock = variant ? variant.stock : product.stock;
  const lines = await readCart();
  const line = lines.find((l) => l.p === productId && (l.v ?? "") === (variant?.id ?? ""));
  const want = (line?.q ?? 0) + Math.max(1, Math.floor(qty));
  if (stock <= 0) return { ok: false, error: "Out of stock." };
  if (line) line.q = Math.min(want, stock, 99);
  else lines.push({ p: productId, v: variant?.id, q: Math.min(want, stock, 99) });
  await writeCart(lines);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setCartQty(key: string, qty: number) {
  const [p, v] = key.split(":");
  const lines = await readCart();
  const line = lines.find((l) => l.p === p && (l.v ?? "") === (v ?? ""));
  if (line) line.q = Math.max(0, Math.min(99, Math.floor(qty)));
  await writeCart(lines.filter((l) => l.q > 0));
  revalidatePath("/", "layout");
}

export async function removeFromCart(key: string) {
  await setCartQty(key, 0);
}

export async function applyPromo(_: unknown, form: FormData) {
  const code = String(form.get("code") ?? "").trim().toUpperCase();
  if (!code) {
    await writePromo(null);
    revalidatePath("/cart");
    return { ok: true, message: "" };
  }
  const user = await currentUser();
  const res = await checkPromo(code, user?.id ?? null);
  if (!res.ok) return { ok: false, message: res.error };
  await writePromo(code);
  revalidatePath("/", "layout");
  return { ok: true, message: `Code ${code} applied` };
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

export async function addManyToCart(items: { productId: string; qty: number }[]) {
  const products = await db.product.findMany({ where: { id: { in: items.map((i) => i.productId) }, status: "ACTIVE", stock: { gt: 0 } } });
  const lines = await readCart();
  for (const it of items) {
    const p = products.find((x) => x.id === it.productId);
    if (!p) continue;
    const line = lines.find((l) => l.p === p.id && !l.v);
    if (line) line.q = Math.min(line.q + it.qty, p.stock, 99);
    else lines.push({ p: p.id, q: Math.min(it.qty, p.stock, 99) });
  }
  await writeCart(lines);
  revalidatePath("/", "layout");
}

export async function addAllFavoritesToCart() {
  const user = await currentUser();
  const ids = user
    ? (await db.favorite.findMany({ where: { userId: user.id } })).map((f) => f.productId)
    : await readGuestFavs();
  await addManyToCart(ids.map((productId) => ({ productId, qty: 1 })));
}

export async function clearCart() {
  await writeCart([]);
  await writePromo(null);
  revalidatePath("/", "layout");
}
