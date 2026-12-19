import "server-only";
import { db } from "./db";
import { samePhone, toLatinDigits } from "./format";

type Line = { unit: number; qty: number; product: { categoryId: string } };

/** Who is using a code: the signed-in account and/or the phone and e-mail given at checkout. */
export type PromoCustomer = { userId: string | null; phone?: string | null; email?: string | null };

/** Has this customer (account, e-mail or phone) placed a non-cancelled order, optionally with `code`? */
async function hasOrdered(who: PromoCustomer, code?: string) {
  const base = { status: { not: "CANCELLED" }, ...(code ? { promoCode: code } : {}) };
  const or = [
    ...(who.userId ? [{ userId: who.userId }] : []),
    ...(who.email ? [{ email: { equals: who.email, mode: "insensitive" as const } }] : []),
  ];
  if (or.length && (await db.order.count({ where: { ...base, OR: or } })) > 0) return true;
  // phones are stored in several formats ("050…", "+971 50 …"): narrow by the last 4 digits, then compare in full
  const digits = toLatinDigits(who.phone ?? "").replace(/\D/g, "");
  if (digits.length < 8) return false;
  const candidates = await db.order.findMany({ where: { ...base, phone: { contains: digits.slice(-4) } }, select: { phone: true } });
  return candidates.some((o) => samePhone(o.phone, who.phone!));
}

export async function checkPromo(code: string, who: PromoCustomer) {
  const promo = await db.promoCode.findUnique({ where: { code: code.toUpperCase() } });
  const now = new Date();
  if (!promo) return { ok: false as const, error: "This code does not exist." };
  if (promo.startsAt && promo.startsAt > now) return { ok: false as const, error: "This code is not active yet." };
  if (promo.endsAt && promo.endsAt < now) return { ok: false as const, error: "This code has expired." };
  if (promo.usageLimit != null && promo.used >= promo.usageLimit)
    return { ok: false as const, error: "This code has been used up." };
  if (promo.firstOrderOnly && (await hasOrdered(who)))
    return { ok: false as const, error: "This code is for your first order only." };
  if (promo.onePerCustomer && (await hasOrdered(who, promo.code)))
    return { ok: false as const, error: "You have already used this code." };
  // guests: the phone is only known at checkout, so these codes are checked again when the order is placed
  const checkedLater = (promo.firstOrderOnly || promo.onePerCustomer) && !who.userId && !who.phone;
  return { ok: true as const, promo, checkedLater };
}

export type Totals = {
  subtotal: number;
  discount: number;
  delivery: number;
  total: number;
  promoCode: string | null;
  promoLabel: string | null;
  /** the code's description from Admin → Promotions ("" = none) */
  promoDescription: string | null;
  /** first-order / one-per-customer code for a guest: confirmed when the order is placed */
  promoCheckedLater: boolean;
  promoError: string | null;
  /** with promoError "This code needs an order of at least {amount}." */
  promoMinCents: number | null;
  /** null when the shop has no free-delivery threshold */
  freeDeliveryLeft: number | null;
};

export async function computeTotals(opts: {
  lines: Line[];
  subtotal: number;
  promoCode: string | null;
  customer: PromoCustomer;
  /** the shop's one delivery rate: getDelivery() from lib/store */
  delivery: { feeCents: number; freeOverCents: number | null };
}): Promise<Totals> {
  const { lines, subtotal, customer, delivery: rate } = opts;
  let discount = 0;
  let freeShip = false;
  let promoLabel: string | null = null;
  let promoDescription: string | null = null;
  let promoCheckedLater = false;
  let promoError: string | null = null;
  let promoMinCents: number | null = null;
  let promoCode: string | null = null;

  if (opts.promoCode) {
    const res = await checkPromo(opts.promoCode, customer);
    if (!res.ok) promoError = res.error;
    else if (subtotal < res.promo.minOrderCents) {
      promoError = "This code needs an order of at least {amount}.";
      promoMinCents = res.promo.minOrderCents;
    } else {
      const p = res.promo;
      promoCode = p.code;
      promoDescription = p.description.trim() || null;
      promoCheckedLater = res.checkedLater;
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

  const threshold = rate.freeOverCents;
  const delivery = freeShip || (threshold != null && subtotal >= threshold) ? 0 : rate.feeCents;
  const total = Math.max(0, subtotal - discount + delivery);
  return {
    subtotal, discount, delivery, total, promoCode, promoLabel, promoDescription, promoCheckedLater, promoError, promoMinCents,
    freeDeliveryLeft: threshold == null ? null : Math.max(0, threshold - subtotal),
  };
}
