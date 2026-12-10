import "server-only";
import { db } from "./db";

type Line = { unit: number; qty: number; product: { categoryId: string } };

export async function checkPromo(code: string, userId: string | null) {
  const promo = await db.promoCode.findUnique({ where: { code: code.toUpperCase() } });
  const now = new Date();
  if (!promo) return { ok: false as const, error: "This code does not exist." };
  if (promo.startsAt && promo.startsAt > now) return { ok: false as const, error: "This code is not active yet." };
  if (promo.endsAt && promo.endsAt < now) return { ok: false as const, error: "This code has expired." };
  if (promo.usageLimit != null && promo.used >= promo.usageLimit)
    return { ok: false as const, error: "This code has been used up." };
  if (promo.firstOrderOnly || promo.onePerCustomer) {
    if (userId) {
      const where = promo.firstOrderOnly ? { userId } : { userId, promoCode: promo.code };
      if ((await db.order.count({ where })) > 0)
        return { ok: false as const, error: promo.firstOrderOnly ? "This code is for your first order only." : "You have already used this code." };
    }
  }
  return { ok: true as const, promo };
}

export type Totals = {
  subtotal: number;
  discount: number;
  delivery: number;
  total: number;
  promoCode: string | null;
  promoLabel: string | null;
  promoError: string | null;
  freeDeliveryLeft: number;
};

export async function computeTotals(opts: {
  lines: Line[];
  subtotal: number;
  promoCode: string | null;
  userId: string | null;
  zone?: { feeCents: number; freeOverCents: number | null } | null;
  freeDeliveryOver: number;
}): Promise<Totals> {
  const { lines, subtotal, userId, zone, freeDeliveryOver } = opts;
  let discount = 0;
  let freeShip = false;
  let promoLabel: string | null = null;
  let promoError: string | null = null;
  let promoCode: string | null = null;

  if (opts.promoCode) {
    const res = await checkPromo(opts.promoCode, userId);
    if (!res.ok) promoError = res.error;
    else if (subtotal < res.promo.minOrderCents) promoError = "Your order is below this code's minimum.";
    else {
      const p = res.promo;
      promoCode = p.code;
      const base = p.categoryId
        ? lines.filter((l) => l.product.categoryId === p.categoryId).reduce((s, l) => s + l.unit * l.qty, 0)
        : subtotal;
      if (p.type === "PERCENT") {
        discount = Math.round((base * p.value) / 100);
        promoLabel = `Promo ${p.code} (−${p.value}%)`;
      } else if (p.type === "FIXED") {
        discount = Math.min(p.value, base);
        promoLabel = `Promo ${p.code}`;
      } else {
        freeShip = true;
        promoLabel = `Promo ${p.code} (free delivery)`;
      }
    }
  }

  const threshold = zone ? zone.freeOverCents : freeDeliveryOver;
  let delivery = zone ? zone.feeCents : 0;
  if (freeShip || (threshold != null && subtotal >= threshold)) delivery = 0;
  const total = Math.max(0, subtotal - discount + delivery);
  return {
    subtotal, discount, delivery, total, promoCode, promoLabel, promoError,
    freeDeliveryLeft: Math.max(0, freeDeliveryOver - subtotal),
  };
}
