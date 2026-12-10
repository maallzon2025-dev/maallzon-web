"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";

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
  await db.order.update({
    where: { id: order.id },
    data: {
      status: step.to,
      // cash/card on delivery is collected when delivered
      ...(step.to === "DELIVERED" && order.paymentMethod !== "ONLINE" ? { paymentStatus: "PAID" } : {}),
      events: { create: { title: step.title, detail: `by ${user.name}`, color: step.color } },
    },
  });
  done(order.number);
}

export async function cancelOrder(orderId: string) {
  const { user, order } = await loadFor(orderId, ["OWNER", "MANAGER"]);
  if (order.status === "CANCELLED" || order.status === "DELIVERED") return;
  await db.$transaction(async (tx) => {
    // put the stock back
    for (const i of order.items) {
      if (!i.productId) continue;
      const v = i.variant ? await tx.variant.findFirst({ where: { productId: i.productId, OR: [{ sku: i.sku }, { name: i.variant }] } }) : null;
      if (v) await tx.variant.update({ where: { id: v.id }, data: { stock: { increment: i.qty } } });
      await tx.product.update({ where: { id: i.productId }, data: { sold: { decrement: i.qty }, ...(v ? {} : { stock: { increment: i.qty } }) } });
    }
    await tx.order.update({
      where: { id: order.id },
      data: { status: "CANCELLED", events: { create: { title: "Order cancelled", detail: `by ${user.name}`, color: "red" } } },
    });
  });
  done(order.number);
}

export async function markPaid(orderId: string) {
  const { user, order } = await loadFor(orderId, ["OWNER", "MANAGER", "COURIER"]);
  await db.order.update({
    where: { id: order.id },
    data: { paymentStatus: "PAID", events: { create: { title: "Marked as paid", detail: `by ${user.name}`, color: "green" } } },
  });
  done(order.number);
}

export async function assignCourier(orderId: string, courierId: string) {
  const { user, order } = await loadFor(orderId, ["OWNER", "MANAGER"]);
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
    await db.order.update({ where: { id: o.id }, data: { status: "CONFIRMED", events: { create: { title: "Order confirmed", detail: `by ${user.name}`, color: "green" } } } });
  }
  revalidatePath("/admin", "layout");
}
