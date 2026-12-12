import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";
import { getSettings } from "@/lib/store";
import { money, orderNo, PAYMENT_LABEL, timeOf } from "@/lib/format";
import { PageHead, Panel, th } from "@/components/admin/ui";
import { StatusPill } from "@/components/admin/StatusPill";
import { OrderProgress } from "@/components/OrderProgress";
import { CourierSelect, MarkPaidButton, NoteBox, OrderHeaderActions } from "@/components/admin/OrderActions";

export const metadata = { title: "Order details" };

const DOT: Record<string, string> = { green: "bg-success", orange: "bg-orange", blue: "bg-info", red: "bg-danger", gray: "bg-muted" };

export default async function AdminOrder({ params }: { params: Promise<{ number: string }> }) {
  const user = await requireStaff(["OWNER", "MANAGER", "COURIER"]);
  const n = parseInt((await params).number);
  const order = n
    ? await db.order.findUnique({ where: { number: n }, include: { items: true, events: { orderBy: { createdAt: "desc" } }, user: { include: { _count: { select: { orders: true } } } } } })
    : null;
  if (!order || (user.role === "COURIER" && order.courierId !== user.id)) notFound();
  const [couriers, settings] = await Promise.all([
    db.user.findMany({ where: { role: { in: ["COURIER", "MANAGER", "OWNER"] } }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    getSettings(),
  ]);
  const sym = settings.currencySymbol;
  const canManage = user.role !== "COURIER";
  const today = new Date().toDateString() === order.createdAt.toDateString();
  const initials = order.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const asc = [...order.events].reverse();

  return (
    <>
      <PageHead
        back={{ href: "/admin/orders", label: "Orders" }}
        title={<span className="flex flex-wrap items-center gap-3">Order {orderNo(order.number)} <StatusPill status={order.status} /> <span className="rounded-full bg-[#EEEBE7] px-2.5 py-1 text-[11px] font-medium text-muted">{PAYMENT_LABEL[order.paymentMethod]} · {order.paymentStatus === "PAID" ? "paid" : "not paid yet"}</span></span>}
        sub={`Placed ${today ? "today" : order.createdAt.toLocaleDateString("en-GB")} at ${timeOf(order.createdAt)} · from the ${order.source}`}
      >
        <OrderHeaderActions id={order.id} status={order.status} canManage={canManage} />
      </PageHead>

      <Panel><OrderProgress status={order.status} events={asc} /></Panel>

      <div className="mt-4 grid gap-4 grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Panel title="Items">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-[13px]">
                <thead><tr className="border-b border-line"><th className={th}>Product</th><th className={`${th} !text-right`}>Price</th><th className={`${th} !text-right`}>Qty</th><th className={`${th} !text-right`}>Total</th></tr></thead>
                <tbody>
                  {order.items.map((i) => (
                    <tr key={i.id} className="border-b border-line">
                      <td className="py-3">
                        <span className="flex items-center gap-3">
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-cream"><Image src={i.image} alt="" width={36} height={36} className="h-8 w-auto object-contain" /></span>
                          <span><b className="block">{i.name}{i.variant && i.variant !== "Single can" ? ` · ${i.variant}` : ""}</b><span className="text-[11px] text-muted">{i.sku}</span></span>
                        </span>
                      </td>
                      <td className="text-right">{money(i.priceCents, sym)}</td>
                      <td className="text-right">{i.qty}</td>
                      <td className="text-right font-semibold">{money(i.priceCents * i.qty, sym)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="mt-3 space-y-1.5 text-[13px]">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{money(order.subtotalCents, sym)}</dd></div>
              {order.promoCode && <div className="flex justify-between text-success"><dt>Promo {order.promoCode}</dt><dd>{order.discountCents ? `−${money(order.discountCents, sym)}` : ""}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted">{order.deliveryZone}</dt><dd>{order.deliveryCents ? money(order.deliveryCents, sym) : "Free"}</dd></div>
            </dl>
            <div className="mt-3 flex items-center justify-between border-t border-line pt-3"><b>Total</b><span className="price text-[30px]">{money(order.totalCents, sym)}</span></div>
          </Panel>
          <Panel title="Activity">
            <ul className="space-y-2.5 text-[13px]">
              {order.events.map((e) => (
                <li key={e.id} className="flex items-center gap-3">
                  <span className={`h-2 w-2 rounded-full ${DOT[e.color] ?? DOT.gray}`} />
                  <span className="flex-1"><b>{e.title}</b>{e.detail ? <span className="text-muted"> {e.detail}</span> : null}</span>
                  <span className="text-[11px] text-muted">{e.createdAt.toLocaleDateString("en-GB") === new Date().toLocaleDateString("en-GB") ? "" : e.createdAt.toLocaleDateString("en-GB") + " "}{timeOf(e.createdAt)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Customer">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-orange text-[13px] font-bold text-white">{initials}</span>
              <span>
                <b className="block text-[14px] text-orange-deep">{order.name}</b>
                <span className="text-[11px] text-muted">{order.user ? `${order.user._count.orders} orders · customer since ${order.user.createdAt.toLocaleDateString("en-GB")}` : "Guest checkout"}</span>
              </span>
            </div>
            {order.email && <a href={`mailto:${order.email}`} className="mt-3 block text-[13px]">{order.email}</a>}
            <a href={`tel:${order.phone}`} className="mt-1 block text-[13px]">{order.phone}</a>
          </Panel>
          <Panel title="Delivery">
            <p className="text-[13px]">{order.street}{order.apartment ? `, ${order.apartment}` : ""}<br />{order.city}</p>
            {order.note && <p className="mt-2 text-[12px] text-muted">Note: “{order.note}”</p>}
            {canManage && (
              <>
                <p className="label mt-4">Courier</p>
                <CourierSelect id={order.id} value={order.courierId ?? ""} couriers={couriers} />
              </>
            )}
          </Panel>
          <Panel title="Payment">
            <p className="flex justify-between text-[13px]"><span>{PAYMENT_LABEL[order.paymentMethod]}</span><b>{order.paymentStatus === "PAID" ? "Paid" : `${money(order.totalCents, sym)} to collect`}</b></p>
            {order.paymentStatus !== "PAID" && order.status !== "CANCELLED" && <MarkPaidButton id={order.id} />}
          </Panel>
          {canManage && (
            <Panel title="Internal note"><NoteBox id={order.id} value={order.internalNote ?? ""} /></Panel>
          )}
          <Link href={`/order/${order.number}`} target="_blank" className="block text-center text-[12px] font-semibold text-orange-deep">View customer&apos;s order page →</Link>
        </div>
      </div>
    </>
  );
}
