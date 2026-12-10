"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { cartDetails, readPromo, writeCart, writePromo } from "@/lib/cart";
import { computeTotals } from "@/lib/promo";
import { currentUser } from "@/lib/session";
import { getSettings } from "@/lib/store";

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(100),
  phone: z.string().trim().min(5, "Please enter your phone number").max(30),
  email: z.union([z.literal(""), z.string().trim().email("Please enter a valid email")]).optional(),
  city: z.string().trim().min(1, "Please choose a city").max(80),
  street: z.string().trim().max(200).optional().default(""),
  apartment: z.string().trim().max(80).optional(),
  note: z.string().trim().max(500).optional(),
  zone: z.string().min(1, "Please choose a delivery method"),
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

  const zone = await db.deliveryZone.findFirst({ where: { id: f.zone, enabled: true } });
  if (!zone) return { error: "Please choose a delivery method." };
  if (!zone.isPickup && !f.street) return { error: "Please enter your street and house number." };

  const cart = await cartDetails();
  if (!cart.items.length) return { error: "Your cart is empty." };

  const user = await currentUser();
  const totals = await computeTotals({
    lines: cart.items.map((i) => ({ unit: i.unit, qty: i.qty, product: { categoryId: i.product.categoryId } })),
    subtotal: cart.subtotal,
    promoCode: await readPromo(),
    userId: user?.id ?? null,
    zone,
    freeDeliveryOver: settings.freeDeliveryOver,
  });

  let created: { number: number; token: string | null };
  try {
    created = await db.$transaction(async (tx) => {
      // re-check stock inside the transaction and reserve it
      for (const i of cart.items) {
        if (i.variant) {
          const v = await tx.variant.findUnique({ where: { id: i.variant.id } });
          if (!v || v.stock < i.qty) throw new StockError(`Only ${v?.stock ?? 0} left of ${i.product.name} (${i.variant.name}).`);
          await tx.variant.update({ where: { id: v.id }, data: { stock: { decrement: i.qty } } });
        } else {
          const p = await tx.product.findUnique({ where: { id: i.product.id } });
          if (!p || p.stock < i.qty) throw new StockError(`Only ${p?.stock ?? 0} left of ${i.product.name}.`);
        }
        // the product's own stock is the single-unit stock; pack variants keep their own count
        await tx.product.update({
          where: { id: i.product.id },
          data: { sold: { increment: i.qty }, ...(i.variant ? {} : { stock: { decrement: i.qty } }) },
        });
      }
      const last = await tx.order.findFirst({ orderBy: { number: "desc" }, select: { number: true } });
      const order = await tx.order.create({
        data: {
          number: (last?.number ?? 10000) + 1,
          userId: user?.id,
          name: f.name, phone: f.phone, email: f.email || user?.email || null,
          city: f.city, street: zone.isPickup ? f.street || "Pick up" : f.street, apartment: f.apartment || null, note: f.note || null,
          deliveryZone: zone.name, deliveryCents: totals.delivery,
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
      if (totals.promoCode) await tx.promoCode.update({ where: { code: totals.promoCode }, data: { used: { increment: 1 } } });
      return order;
    });
  } catch (e) {
    if (e instanceof StockError) return { error: e.message };
    console.error("placeOrder failed", e);
    return { error: "Could not place the order. Please try again." };
  }

  // remember the address for next time
  if (user && !zone.isPickup) {
    const has = await db.address.count({ where: { userId: user.id } });
    if (!has) await db.address.create({ data: { userId: user.id, city: f.city, street: f.street, apartment: f.apartment, isDefault: true } });
  }

  await writeCart([]);
  await writePromo(null);
  revalidatePath("/", "layout");
  redirect(`/order/${created.number}?t=${created.token}&new=1`);
}

export async function trackOrder(_: { error: string } | null, form: FormData) {
  const raw = String(form.get("number") ?? "").replace(/\D/g, "");
  const contact = String(form.get("contact") ?? "").trim().toLowerCase();
  const number = parseInt(raw);
  if (!number || !contact) return { error: "Enter your order number and the phone or email you used." };
  const order = await db.order.findUnique({ where: { number } });
  const digits = (s: string) => s.replace(/\D/g, "");
  const match =
    order &&
    ((order.email && order.email.toLowerCase() === contact) || (digits(contact).length >= 5 && digits(order.phone).endsWith(digits(contact))));
  if (!order || !match) return { error: "We couldn't find an order with those details." };
  let token = order.token;
  if (!token) {
    token = crypto.randomUUID();
    await db.order.update({ where: { id: order.id }, data: { token } });
  }
  redirect(`/order/${order.number}?t=${token}`);
}
