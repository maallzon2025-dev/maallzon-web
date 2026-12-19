"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { cartDetails, readPromo, writeCart, writePromo } from "@/lib/cart";
import { computeTotals } from "@/lib/promo";
import { currentUser } from "@/lib/session";
import { getDelivery, getSettings } from "@/lib/store";
import { EMIRATES, phoneDisplay, phoneIntl, samePhone, toLatinDigits } from "@/lib/format";
import { clientIp, isLimited, recordFailure } from "@/lib/ratelimit";
import { notifyNewOrder } from "@/lib/telegram";

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(100),
  phone: z.string().trim().min(1, "Please enter your phone number").max(30, "Phone number is too long")
    .refine((v) => phoneIntl(v).length >= 8 && phoneIntl(v).length <= 15, "Please enter a valid phone number"),
  email: z.union([z.literal(""), z.string().trim().email("Please enter a valid email")]).optional(),
  city: z.enum(EMIRATES, { message: "Please choose your emirate" }),
  street: z.string().trim().min(3, "Please enter your address").max(300),
  payment: z.enum(["COD", "CARD_ON_DELIVERY", "ONLINE"]),
});

export type CheckoutState = { error: string; values?: Record<string, string> } | null;

class StockError extends Error {}

export async function placeOrder(_: CheckoutState, form: FormData): Promise<CheckoutState> {
  const values = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  const res = await submitOrder(values);
  return res ? { ...res, values } : null;
}

async function submitOrder(values: Record<string, string>): Promise<{ error: string } | null> {
  const parsed = schema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const f = parsed.data;

  const settings = await getSettings();
  if (!settings.isOpen) return { error: "The store is not taking orders right now. Please try again later." };
  if (f.payment === "COD" && !settings.codEnabled) return { error: "Cash on delivery is not available." };
  if (f.payment === "CARD_ON_DELIVERY" && !settings.cardOnDelivery) return { error: "Card on delivery is not available." };
  if (f.payment === "ONLINE" && !settings.onlinePayments) return { error: "Online payment is not available yet. Please choose pay on delivery." };

  // checkout has no delivery-method step: every order is delivered at the shop's one rate
  const delivery = await getDelivery();

  const cart = await cartDetails();
  if (!cart.items.length) return { error: "Your cart is empty." };

  const user = await currentUser();
  const phone = phoneDisplay(f.phone);
  const promoCode = await readPromo();
  const totals = await computeTotals({
    lines: cart.items.map((i) => ({ unit: i.unit, qty: i.qty, product: { categoryId: i.product.categoryId } })),
    subtotal: cart.subtotal,
    promoCode,
    customer: { userId: user?.id ?? null, phone, email: f.email || user?.email },
    delivery,
  });
  // the total on the page included this code: say why it no longer counts instead of silently charging more
  if (promoCode && totals.promoError) {
    await writePromo(null);
    revalidatePath("/", "layout");
    return { error: totals.promoMinCents != null ? "Your promo code no longer applies to this cart. We removed it — please check the new total." : totals.promoError };
  }
  // a price, the stock or the delivery fee changed while the page was open: show the new total first
  if (values.shownTotal && Number(values.shownTotal) !== totals.total) {
    revalidatePath("/", "layout");
    return { error: "Your cart has changed. Please check the items and the new total, then place the order again." };
  }

  let created: { number: number; token: string | null } | null = null;
  // two orders placed at the same moment can pick the same number: retry on that clash
  for (let attempt = 0; !created; attempt++) try {
    created = await db.$transaction(async (tx) => {
      // re-check stock inside the transaction and reserve it
      // each decrement only applies while enough stock is left, so parallel orders can't oversell
      for (const i of cart.items) {
        if (i.variant) {
          const r = await tx.variant.updateMany({ where: { id: i.variant.id, stock: { gte: i.qty } }, data: { stock: { decrement: i.qty } } });
          if (!r.count) {
            const v = await tx.variant.findUnique({ where: { id: i.variant.id }, select: { stock: true } });
            throw new StockError(`Only ${v?.stock ?? 0} left of ${i.product.name} (${i.variant.name}).`);
          }
        } else {
          const r = await tx.product.updateMany({ where: { id: i.product.id, stock: { gte: i.qty } }, data: { stock: { decrement: i.qty } } });
          if (!r.count) {
            const p = await tx.product.findUnique({ where: { id: i.product.id }, select: { stock: true } });
            throw new StockError(`Only ${p?.stock ?? 0} left of ${i.product.name}.`);
          }
        }
        // the product's own stock is the single-unit stock; pack variants keep their own count
        await tx.product.update({
          where: { id: i.product.id },
          data: { sold: { increment: i.qty } },
        });
      }
      const last = await tx.order.findFirst({ orderBy: { number: "desc" }, select: { number: true } });
      const order = await tx.order.create({
        data: {
          number: (last?.number ?? 10000) + 1,
          userId: user?.id,
          name: f.name, phone, email: f.email || user?.email || null,
          city: f.city, street: f.street, apartment: null, note: null,
          deliveryZone: delivery.name, deliveryCents: totals.delivery,
          paymentMethod: f.payment,
          subtotalCents: totals.subtotal, discountCents: totals.discount, totalCents: totals.total,
          promoCode: totals.promoCode,
          items: {
            create: cart.items.map((i) => ({
              productId: i.product.id, name: i.product.name, variant: i.variant?.name ?? null,
              sku: i.variant?.sku ?? i.product.sku, image: i.product.image, priceCents: i.unit, qty: i.qty,
            })),
          },
          events: { create: [{ title: "Order placed", detail: "on the website", color: "blue" }] },
        },
        select: { number: true, token: true },
      });
      if (totals.promoCode) {
        // count the use only while the code still has uses left
        const promo = await tx.promoCode.findUniqueOrThrow({ where: { code: totals.promoCode }, select: { usageLimit: true } });
        const r = await tx.promoCode.updateMany({
          where: { code: totals.promoCode, ...(promo.usageLimit != null ? { used: { lt: promo.usageLimit } } : {}) },
          data: { used: { increment: 1 } },
        });
        if (!r.count) throw new StockError(`Promo code ${totals.promoCode} has just been used up. Please remove it and try again.`);
      }
      return order;
    });
  } catch (e) {
    if (e instanceof StockError) return { error: e.message };
    const clash = typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "P2002";
    if (clash && attempt < 4) continue;
    console.error("placeOrder failed", e);
    return { error: "Could not place the order. Please try again." };
  }

  // remember the address for next time
  if (user) {
    const has = await db.address.count({ where: { userId: user.id } });
    if (!has) await db.address.create({ data: { userId: user.id, city: f.city, street: f.street, isDefault: true } });
  }

  // tell the shop on Telegram (never blocks or fails the order)
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  await notifyNewOrder({
    number: created.number,
    name: f.name, phone, city: f.city, street: f.street, paymentMethod: f.payment,
    subtotalCents: totals.subtotal, discountCents: totals.discount, deliveryCents: totals.delivery, totalCents: totals.total,
    promoCode: totals.promoCode,
    items: cart.items.map((i) => ({ name: i.product.name, variant: i.variant?.name ?? null, qty: i.qty, priceCents: i.unit })),
    adminUrl: host ? `https://${host}/admin/orders/${created.number}` : null,
  });

  await writeCart([]);
  await writePromo(null);
  revalidatePath("/", "layout");
  redirect(`/order/${created.number}?t=${created.token}&new=1`);
}

export async function trackOrder(_: { error: string } | null, form: FormData) {
  const raw = toLatinDigits(String(form.get("number") ?? "")).replace(/\D/g, "");
  const contact = String(form.get("contact") ?? "").trim().toLowerCase();
  const number = raw.length <= 9 ? parseInt(raw) : 0;
  if (!number || !contact) return { error: "Enter your order number and the phone or email you used." };
  // stops guessing phone numbers against order numbers: 10 misses per IP per hour
  const ip = await clientIp();
  if (await isLimited(`track:${ip}`, 10)) return { error: "Too many attempts. Please try again in an hour." };
  const order = await db.order.findUnique({ where: { number } });
  const match = order && ((order.email && order.email.toLowerCase() === contact) || samePhone(order.phone, contact));
  if (!order || !match) {
    await recordFailure(`track:${ip}`, 60 * 60 * 1000);
    return { error: "We couldn't find an order with those details." };
  }
  let token = order.token;
  if (!token) {
    token = crypto.randomUUID();
    await db.order.update({ where: { id: order.id }, data: { token } });
  }
  redirect(`/order/${order.number}?t=${token}`);
}
