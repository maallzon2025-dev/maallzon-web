import "server-only";
import { db } from "@/lib/db";
import { toLatinDigits, uaeDayStart } from "@/lib/format";
import type { Prisma } from "@/generated/prisma/client";

/** The order list filters, shared by the Orders page and its CSV export so both show the same orders. */
export type OrderFilters = { status?: string; q?: string; range?: string; pay?: string };

export const ORDER_STATUSES = ["PLACED", "CONFIRMED", "PACKING", "ON_THE_WAY", "DELIVERED", "CANCELLED"] as const;
export const RANGES = ["today", "7", "30"] as const;
export const PAY_METHODS = ["COD", "CARD_ON_DELIVERY", "ONLINE"] as const;

const MAX_INT = 2147483647;

/** "#MZ-10482", "mz10482" or "10482" → 10482; anything else → null. */
export function orderNumberOf(q: string) {
  const m = toLatinDigits(q.trim()).match(/^#?(?:mz-?)?(\d{1,9})$/i);
  const n = m ? Number(m[1]) : 0;
  return n > 0 && n <= MAX_INT ? n : null;
}

/** Last 9 digits when the text looks like a phone number (7 or more digits), else null. */
export function phoneDigitsOf(q: string) {
  const d = toLatinDigits(q).replace(/\D/g, "");
  return d.length >= 7 ? d.slice(-9) : null;
}

/** Ids of orders whose phone, compared digits-only, contains these digits (phones are stored as typed). */
export async function ordersByPhone(digits: string) {
  const rows = await db.$queryRaw<{ id: string }[]>`SELECT id FROM "Order" WHERE regexp_replace(phone, '[^0-9]', '', 'g') LIKE ${"%" + digits + "%"} LIMIT 500`;
  return rows.map((r) => r.id);
}

/** Text search over orders: order number, name, email or phone (any phone format). */
export async function orderSearch(qRaw: string): Promise<Prisma.OrderWhereInput> {
  const q = qRaw.trim().slice(0, 100);
  const num = orderNumberOf(q);
  const digits = num ? null : phoneDigitsOf(q);
  const ids = digits ? await ordersByPhone(digits) : [];
  return {
    OR: [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { phone: { contains: q, mode: "insensitive" } },
      ...(num ? [{ number: num }] : []),
      ...(ids.length ? [{ id: { in: ids } }] : []),
    ],
  };
}

/** Only the values the filters accept; anything else is dropped (so a bad URL never crashes the page). */
export function cleanFilters(sp: OrderFilters): OrderFilters {
  return {
    status: (ORDER_STATUSES as readonly string[]).includes(sp.status ?? "") ? sp.status : undefined,
    q: sp.q?.trim() ? sp.q.trim().slice(0, 100) : undefined,
    range: (RANGES as readonly string[]).includes(sp.range ?? "") ? sp.range : undefined,
    pay: (PAY_METHODS as readonly string[]).includes(sp.pay ?? "") ? sp.pay : undefined,
  };
}

/**
 * `and` = every filter except the status tab (used for the tab counts); `where` adds the status.
 * Couriers only ever see the orders assigned to them.
 */
export async function orderWhere(f: OrderFilters, user: { id: string; role: string }) {
  const and: Prisma.OrderWhereInput[] = [user.role === "COURIER" ? { courierId: user.id } : {}];
  if (f.q) and.push(await orderSearch(f.q));
  if (f.range) and.push({ createdAt: { gte: uaeDayStart(new Date(), f.range === "today" ? 0 : Number(f.range) - 1) } });
  if (f.pay) and.push({ paymentMethod: f.pay });
  const where: Prisma.OrderWhereInput = { AND: [...and, ...(f.status ? [{ status: f.status }] : [])] };
  return { and, where };
}
