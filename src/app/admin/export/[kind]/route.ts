import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { PAYMENT_LABEL, STATUS_LABEL, uaeDayKey, uaeDayStart, uaeStamp } from "@/lib/format";
import { cleanFilters, orderWhere } from "../../(panel)/orders/where";

function csv(rows: (string | number | null | undefined)[][]) {
  return rows
    .map((r) =>
      r.map((v) => {
        let s = v == null ? "" : String(v);
        if (/^[=+\-@]/.test(s)) s = "'" + s; // stop spreadsheet formula injection
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      }).join(","),
    )
    .join("\n");
}

export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const user = await currentUser();
  if (!user || !["OWNER", "MANAGER"].includes(user.role)) return new Response("Forbidden", { status: 403 });
  const { kind } = await params;
  const url = new URL(req.url);
  let body = "";
  if (kind === "orders") {
    // ?days=N (dashboard) limits the report to the last N UAE days; the Orders page sends its own filters
    const days = Number(url.searchParams.get("days"));
    const where = days > 0 && days <= 3660
      ? { createdAt: { gte: uaeDayStart(new Date(), Math.floor(days) - 1) } }
      : (await orderWhere(cleanFilters(Object.fromEntries(url.searchParams)), user)).where;
    const orders = await db.order.findMany({ where, orderBy: { createdAt: "desc" }, include: { items: true } });
    body = csv([
      ["Order", "Date", "Customer", "Phone", "Email", "City", "Street", "Items", "Subtotal", "Discount", "Delivery", "Total", "Payment", "Paid", "Status", "Promo"],
      ...orders.map((o) => [
        `MZ-${o.number}`, uaeStamp(o.createdAt), o.name, o.phone, o.email, o.city, o.street,
        o.items.reduce((s, i) => s + i.qty, 0), (o.subtotalCents / 100).toFixed(2), (o.discountCents / 100).toFixed(2),
        (o.deliveryCents / 100).toFixed(2), (o.totalCents / 100).toFixed(2), PAYMENT_LABEL[o.paymentMethod], o.paymentStatus,
        STATUS_LABEL[o.status], o.promoCode,
      ]),
    ]);
  } else if (kind === "customers") {
    const users = await db.user.findMany({ where: { role: "CUSTOMER" }, include: { orders: { select: { totalCents: true, status: true } } } });
    body = csv([
      ["Name", "Email", "Phone", "Orders", "Total spent", "Joined", "Newsletter"],
      ...users.map((u) => {
        const live = u.orders.filter((o) => o.status !== "CANCELLED");
        return [u.name, u.email, u.phone, live.length, (live.reduce((s, o) => s + o.totalCents, 0) / 100).toFixed(2), uaeStamp(u.createdAt), u.newsletter ? "yes" : "no"];
      }),
    ]);
  } else if (kind === "subscribers") {
    const subs = await db.subscriber.findMany({ orderBy: { createdAt: "desc" } });
    body = csv([["Email", "Subscribed"], ...subs.map((s) => [s.email, uaeStamp(s.createdAt)])]);
  } else if (kind === "products") {
    const products = await db.product.findMany({ include: { category: true }, orderBy: { name: "asc" } });
    body = csv([
      ["SKU", "Name", "Category", "Price", "Old price", "Cost", "Stock", "Status", "Barcode"],
      ...products.map((p) => [p.sku, p.name, p.category.name, (p.priceCents / 100).toFixed(2), p.oldPriceCents ? (p.oldPriceCents / 100).toFixed(2) : "", p.costCents ? (p.costCents / 100).toFixed(2) : "", p.stock, p.status, p.barcode]),
    ]);
  } else {
    return new Response("Not found", { status: 404 });
  }
  return new Response("\uFEFF" + body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="maallzon-${kind}-${uaeDayKey(new Date())}.csv"`,
    },
  });
}
