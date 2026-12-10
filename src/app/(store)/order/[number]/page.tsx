import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { db } from "@/lib/db";
import { currentUser, STAFF_ROLES } from "@/lib/session";
import { getSettings } from "@/lib/store";
import { money, orderNo, PAYMENT_LABEL, STATUS_LABEL, STATUS_TAG } from "@/lib/format";
import { OrderProgress } from "@/components/OrderProgress";

export const metadata = { title: "Your order" };

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string; new?: string }> };

export default async function OrderPage({ params, searchParams }: Props) {
  const { number } = await params;
  const { t, new: isNew } = await searchParams;
  const n = parseInt(number);
  if (!n) notFound();
  const [order, user, settings] = await Promise.all([
    db.order.findUnique({ where: { number: n }, include: { items: true, events: { orderBy: { createdAt: "asc" } } } }),
    currentUser(),
    getSettings(),
  ]);
  const allowed = order && ((t && order.token && t === order.token) || (user && (order.userId === user.id || STAFF_ROLES.includes(user.role))));
  if (!order || !allowed) notFound();
  const sym = settings.currencySymbol;
  const count = order.items.reduce((s, i) => s + i.qty, 0);
  const paid = order.paymentStatus === "PAID";

  return (
    <div className="container-mz max-w-[900px] pb-16 pt-8">
      {isNew ? (
        <section className="relative overflow-hidden rounded-[24px] bg-ink px-6 py-10 text-center text-white">
          <Image src="/products/red-bull-24.png" alt="" width={232} height={225} className="absolute -bottom-6 -left-6 hidden w-[180px] sm:block" />
          <Image src="/products/pofak-cheese-curls.png" alt="" width={208} height={240} className="absolute -bottom-6 -right-4 hidden w-[150px] rotate-12 sm:block" />
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orange"><Check size={28} strokeWidth={3} /></span>
          <h1 className="display mt-5 text-[44px] sm:text-[56px]">Thank you!<br />Your order is in.</h1>
          <p className="mx-auto mt-3 max-w-[420px] text-[14px] text-white/85">
            Order <b className="text-white">{orderNo(order.number)}</b> is received.{order.email ? <> We&apos;ll send updates to {order.email}.</> : " We'll call you to confirm."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href="#status" className="btn btn-primary">Track my order</a>
            <Link href="/shop" className="btn bg-white text-ink">Continue shopping</Link>
          </div>
        </section>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="display text-[44px]">Order {orderNo(order.number)}</h1>
          <span className={`tag ${STATUS_TAG[order.status]}`}>{STATUS_LABEL[order.status]}</span>
        </div>
      )}

      <section id="status" className="card mt-4 scroll-mt-6 p-6">
        <h2 className="mb-4 text-[15px] font-bold">Delivery status</h2>
        <OrderProgress status={order.status} events={order.events} />
        {order.status === "PLACED" && <p className="mt-3 text-[12px] text-muted">We&apos;ve received your order and will confirm it shortly.</p>}
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <section className="card p-6">
          <h2 className="mb-4 text-[15px] font-bold">Items ({count})</h2>
          <ul className="space-y-3 border-b border-line pb-4">
            {order.items.map((i) => (
              <li key={i.id} className="flex items-center gap-3 text-[13px]">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-cream"><Image src={i.image} alt="" width={36} height={36} className="h-8 w-auto object-contain" /></span>
                <span className="flex-1">{i.name}{i.variant && i.variant !== "Single can" ? ` · ${i.variant}` : ""} <span className="text-muted">× {i.qty}</span></span>
                <b>{money(i.priceCents * i.qty, sym)}</b>
              </li>
            ))}
          </ul>
          <dl className="space-y-1.5 py-4 text-[13px]">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{money(order.subtotalCents, sym)}</dd></div>
            {order.promoCode && <div className="flex justify-between text-success"><dt>Promo {order.promoCode}</dt><dd>{order.discountCents ? `−${money(order.discountCents, sym)}` : ""}</dd></div>}
            <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{order.deliveryCents ? money(order.deliveryCents, sym) : "Free"}</dd></div>
          </dl>
          <div className="flex items-center justify-between border-t border-line pt-4">
            <b>{paid ? "Total paid" : "Total to pay"}</b>
            <span className="price text-[32px]">{money(order.totalCents, sym)}</span>
          </div>
        </section>
        <div className="space-y-4">
          <section className="card p-5">
            <p className="eyebrow !text-muted">Delivery to</p>
            <b className="mt-2 block text-[14px]">{order.name}</b>
            <p className="mt-1 text-[13px] text-muted">{order.street}{order.apartment ? `, ${order.apartment}` : ""}<br />{order.city}</p>
            <p className="mt-2 text-[12px] text-muted">{order.deliveryZone}</p>
          </section>
          <section className="card p-5">
            <p className="eyebrow !text-muted">Payment</p>
            <b className="mt-2 block text-[14px]">{PAYMENT_LABEL[order.paymentMethod]}</b>
            <p className="mt-1 text-[12px] text-muted">{paid ? "Paid — thank you!" : `Please have ${money(order.totalCents, sym)} ready for the courier.`}</p>
          </section>
          <Link href="/about#contact" className="btn btn-outline w-full">Need help with this order?</Link>
        </div>
      </div>
    </div>
  );
}
