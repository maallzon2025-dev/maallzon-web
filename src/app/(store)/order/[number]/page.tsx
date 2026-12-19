import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { db } from "@/lib/db";
import { currentUser, STAFF_ROLES } from "@/lib/session";
import { getLocale, getMoney, getT } from "@/lib/i18n/server";
import { dateTime, orderNo, PAYMENT_LABEL, STATUS_LABEL, STATUS_TAG } from "@/lib/format";
import { OrderProgress } from "@/components/OrderProgress";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Your order") };
}

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string; new?: string }> };

export default async function OrderPage({ params, searchParams }: Props) {
  const { number } = await params;
  const { t: token, new: isNew } = await searchParams;
  const n = parseInt(number);
  if (!n) notFound();
  const [order, user, t, fmt, { lang }] = await Promise.all([
    db.order.findUnique({ where: { number: n }, include: { items: true, events: { orderBy: { createdAt: "asc" } } } }),
    currentUser(),
    getT(),
    getMoney(),
    getLocale(),
  ]);
  const allowed = order && ((token && order.token && token === order.token) || (user && (order.userId === user.id || STAFF_ROLES.includes(user.role))));
  if (!order || !allowed) notFound();
  const count = order.items.reduce((s, i) => s + i.qty, 0);
  const paid = order.paymentStatus === "PAID";
  const refunded = order.paymentStatus === "REFUNDED";
  const cancelled = order.status === "CANCELLED";
  // the order number is shown in bold inside the translated sentence
  const received = t("Order {number} is received.").split("{number}");

  return (
    <div className="container-mz max-w-[900px] pb-16 pt-8">
      {isNew ? (
        <section className="relative overflow-hidden rounded-[24px] bg-ink px-6 py-10 text-center text-white">
          <Image src="/products/red-bull-24.png" alt="" width={232} height={225} className="absolute -bottom-6 -start-6 hidden w-[180px] sm:block" />
          <Image src="/products/pofak-cheese-curls.png" alt="" width={208} height={240} className="absolute -bottom-6 -end-4 hidden w-[150px] rotate-12 sm:block" />
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orange"><Check size={28} strokeWidth={3} /></span>
          <h1 className="display mt-5 text-[44px] sm:text-[56px]">{t("Thank you!")}<br />{t("Your order is in.")}</h1>
          <p className="mx-auto mt-3 max-w-[420px] text-[14px] text-white/85">
            {received[0]}<b className="text-white">{orderNo(order.number)}</b>{received[1]}{" "}
            {t("We'll call you to confirm.")}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href="#status" className="btn btn-primary">{t("Track my order")}</a>
            <Link href="/shop" className="btn bg-white text-ink">{t("Continue shopping")}</Link>
          </div>
        </section>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="display text-[44px]">{t("Order {number}", { number: orderNo(order.number) })}</h1>
          <span className={`tag ${STATUS_TAG[order.status]}`}>{t(STATUS_LABEL[order.status] ?? order.status)}</span>
          <span className="text-[12px] text-muted">{dateTime(order.createdAt, lang)}</span>
        </div>
      )}

      <section id="status" className="card mt-4 scroll-mt-6 p-6">
        <h2 className="mb-4 text-[15px] font-bold">{t("Delivery status")}</h2>
        <OrderProgress t={t} lang={lang} status={order.status} events={order.events} />
        {order.status === "PLACED" && <p className="mt-3 text-[12px] text-muted">{t("We've received your order and will confirm it shortly.")}</p>}
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <section className="card p-6">
          <h2 className="mb-4 text-[15px] font-bold">{t("Items ({n})", { n: count })}</h2>
          <ul className="space-y-3 border-b border-line pb-4">
            {order.items.map((i) => (
              <li key={i.id} className="flex items-center gap-3 text-[13px]">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-line bg-white"><Image src={i.image} alt="" width={36} height={36} className="h-8 w-auto object-contain" /></span>
                <span className="flex-1">{i.name}{i.variant && i.variant !== "Single can" ? ` · ${t(i.variant)}` : ""} <span className="text-muted">× {i.qty}</span></span>
                <b>{fmt(i.priceCents * i.qty)}</b>
              </li>
            ))}
          </ul>
          <dl className="space-y-1.5 py-4 text-[13px]">
            <div className="flex justify-between"><dt className="text-muted">{t("Subtotal")}</dt><dd>{fmt(order.subtotalCents)}</dd></div>
            {order.promoCode && <div className="flex justify-between text-success"><dt>{t("Promo {code}", { code: order.promoCode })}</dt><dd>{order.discountCents ? `−${fmt(order.discountCents)}` : ""}</dd></div>}
            <div className="flex justify-between"><dt className="text-muted">{t("Delivery")}</dt><dd>{order.deliveryCents ? fmt(order.deliveryCents) : t("Free")}</dd></div>
          </dl>
          <div className="flex items-center justify-between border-t border-line pt-4">
            <b>{paid ? t("Total paid") : cancelled || refunded ? t("Total") : t("Total to pay")}</b>
            <span className="price text-[32px]">{fmt(order.totalCents)}</span>
          </div>
        </section>
        <div className="space-y-4">
          <section className="card p-5">
            <p className="eyebrow !text-muted">{t("Delivery to")}</p>
            <b className="mt-2 block text-[14px]">{order.name}</b>
            <p className="mt-1 text-[13px] text-muted">{order.street}{order.apartment ? `, ${order.apartment}` : ""}<br />{t(order.city)}</p>
          </section>
          <section className="card p-5">
            <p className="eyebrow !text-muted">{t("Payment")}</p>
            <b className="mt-2 block text-[14px]">{t(PAYMENT_LABEL[order.paymentMethod] ?? order.paymentMethod)}</b>
            <p className="mt-1 text-[12px] text-muted">{refunded ? t("Refunded") : cancelled ? t("This order was cancelled") : paid ? t("Paid — thank you!") : order.paymentMethod !== "COD" ? t("{amount} to pay", { amount: fmt(order.totalCents) }) : t("Please have {amount} ready for the courier.", { amount: fmt(order.totalCents) })}</p>
          </section>
          <Link href="/about#contact" className="btn btn-outline w-full">{t("Need help with this order?")}</Link>
        </div>
      </div>
    </div>
  );
}
