"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/admin";
import { STATUS_LABEL } from "@/lib/format";

const NEXT: Record<string, { to: string; title: string; color: string }> = {
  PLACED: { to: "CONFIRMED", title: "Order confirmed", color: "green" },
  CONFIRMED: { to: "PACKING", title: "Packing started", color: "orange" },
  PACKING: { to: "ON_THE_WAY", title: "On the way", color: "orange" },
  ON_THE_WAY: { to: "DELIVERED", title: "Delivered", color: "green" },
};

async function loadFor(orderId: string, roles: ("OWNER" | "MANAGER" | "COURIER")[]) {
  const user = await requireStaff(roles);
  const order = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) throw new Error("Order not found");
  if (user.role === "COURIER" && order.courierId !== user.id) throw new Error("Not your order");
  return { user, order };
}

function done(number: number) {
  revalidatePath("/admin", "layout");
  revalidatePath(`/order/${number}`);
}

export async function advanceOrder(orderId: string) {
  const { user, order } = await loadFor(orderId, ["OWNER", "MANAGER", "COURIER"]);
  const step = NEXT[order.status];
  if (!step) return;
  if (user.role === "COURIER" && order.status !== "ON_THE_WAY") return;
  await db.$transaction(async (tx) => {
    // only moves on if nobody else changed the status in the meantime (double clicks, two staff)
    const r = await tx.order.updateMany({
      where: { id: order.id, status: order.status },
      data: {
        status: step.to,
        // cash/card on delivery is collected when delivered
        ...(step.to === "DELIVERED" && order.paymentMethod !== "ONLINE" ? { paymentStatus: "PAID" } : {}),
      },
    });
    if (r.count) await tx.orderEvent.create({ data: { orderId: order.id, title: step.title, detail: `by ${user.name}`, color: step.color } });
  });
  done(order.number);
}

const PREV: Record<string, string> = { CONFIRMED: "PLACED", PACKING: "CONFIRMED", ON_THE_WAY: "PACKING", DELIVERED: "ON_THE_WAY" };

/** Moves an order back one step after a mis-click. Undoing "Delivered" also undoes the automatic "paid". */
export async function undoStep(orderId: string) {
  const { user, order } = await loadFor(orderId, ["OWNER", "MANAGER"]);
  const to = PREV[order.status];
  if (!to) return;
  const manualPaid = await db.orderEvent.count({ where: { orderId: order.id, title: "Marked as paid" } });
  const resetPaid = order.status === "DELIVERED" && order.paymentMethod !== "ONLINE" && order.paymentStatus === "PAID" && !manualPaid;
  await db.$transaction(async (tx) => {
    const r = await tx.order.updateMany({ where: { id: order.id, status: order.status }, data: { status: to, ...(resetPaid ? { paymentStatus: "UNPAID" } : {}) } });
    if (r.count) {
      await tx.orderEvent.create({
        data: { orderId: order.id, title: `Step undone: back to ${STATUS_LABEL[to]}`, detail: `by ${user.name}${resetPaid ? " · payment set back to not paid" : ""}`, color: "gray" },
      });
    }
  });
  done(order.number);
}

export async function cancelOrder(orderId: string) {
  const { user, order } = await loadFor(orderId, ["OWNER", "MANAGER"]);
  if (order.status === "CANCELLED" || order.status === "DELIVERED") return;
  await db.$transaction(async (tx) => {
    // claim the cancel first: a second (double-clicked or parallel) cancel finds nothing and stops, so stock is put back once
    const r = await tx.order.updateMany({ where: { id: order.id, status: { notIn: ["CANCELLED", "DELIVERED"] } }, data: { status: "CANCELLED" } });
    if (!r.count) return;
    // put the stock back
    for (const i of order.items) {
      if (!i.productId) continue;
      const v = i.variant ? await tx.variant.findFirst({ where: { productId: i.productId, OR: [{ sku: i.sku }, { name: i.variant }] } }) : null;
      if (v) await tx.variant.update({ where: { id: v.id }, data: { stock: { increment: i.qty } } });
      await tx.product.update({ where: { id: i.productId }, data: { sold: { decrement: i.qty }, ...(v ? {} : { stock: { increment: i.qty } }) } });
    }
    // give the promo-code use back, so limited codes are not used up by cancelled orders
    if (order.promoCode) await tx.promoCode.updateMany({ where: { code: order.promoCode, used: { gt: 0 } }, data: { used: { decrement: 1 } } });
    await tx.orderEvent.create({ data: { orderId: order.id, title: "Order cancelled", detail: `by ${user.name}`, color: "red" } });
  });
  done(order.number);
}

export async function markPaid(orderId: string) {
  const { user, order } = await loadFor(orderId, ["OWNER", "MANAGER", "COURIER"]);
  if (order.status === "CANCELLED" || order.paymentStatus !== "UNPAID") return;
  await db.order.update({
    where: { id: order.id },
    data: { paymentStatus: "PAID", events: { create: { title: "Marked as paid", detail: `by ${user.name}`, color: "green" } } },
  });
  done(order.number);
}

/** A cancelled order that was already paid: record that the money went back to the customer. */
export async function markRefunded(orderId: string) {
  const { user, order } = await loadFor(orderId, ["OWNER", "MANAGER"]);
  if (order.status !== "CANCELLED" || order.paymentStatus !== "PAID") return;
  await db.order.update({
    where: { id: order.id },
    data: { paymentStatus: "REFUNDED", events: { create: { title: "Marked as refunded", detail: `by ${user.name}`, color: "blue" } } },
  });
  done(order.number);
}

/** Notes in the activity log that staff sent the customer a WhatsApp update (the message itself is sent from WhatsApp). */
export async function logWhatsAppUpdate(orderId: string) {
  const { user, order } = await loadFor(orderId, ["OWNER", "MANAGER", "COURIER"]);
  await db.orderEvent.create({ data: { orderId: order.id, title: "WhatsApp update opened", detail: `by ${user.name}`, color: "blue" } });
  done(order.number);
}

/** OWNER only, and only for cancelled orders (test orders, duplicates). Items and events go with it. */
export async function deleteOrder(orderId: string) {
  const { order } = await loadFor(orderId, ["OWNER"]);
  if (order.status !== "CANCELLED") return;
  await db.order.delete({ where: { id: order.id } });
  revalidatePath("/admin", "layout");
  redirect("/admin/orders");
}

export async function assignCourier(orderId: string, courierId: string) {
  const { user, order } = await loadFor(orderId, ["OWNER", "MANAGER"]);
  if (order.status === "DELIVERED" || order.status === "CANCELLED") return;
  const courier = courierId ? await db.user.findFirst({ where: { id: courierId, role: { in: ["COURIER", "OWNER", "MANAGER"] } } }) : null;
  await db.order.update({
    where: { id: order.id },
    data: {
      courierId: courier?.id ?? null,
      events: { create: { title: courier ? `Courier assigned: ${courier.name}` : "Courier removed", detail: `by ${user.name}`, color: "blue" } },
    },
  });
  done(order.number);
}

export async function saveNote(orderId: string, note: string) {
  const { order } = await loadFor(orderId, ["OWNER", "MANAGER"]);
  await db.order.update({ where: { id: order.id }, data: { internalNote: note.slice(0, 2000) } });
  done(order.number);
}

export async function bulkConfirm(ids: string[]) {
  const user = await requireStaff();
  const orders = await db.order.findMany({ where: { id: { in: ids }, status: "PLACED" } });
  for (const o of orders) {
    const r = await db.order.updateMany({ where: { id: o.id, status: "PLACED" }, data: { status: "CONFIRMED" } });
    if (r.count) await db.orderEvent.create({ data: { orderId: o.id, title: "Order confirmed", detail: `by ${user.name}`, color: "green" } });
  }
  revalidatePath("/admin", "layout");
}
