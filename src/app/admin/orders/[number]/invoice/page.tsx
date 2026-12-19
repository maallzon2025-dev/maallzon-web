import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";
import { getSettings } from "@/lib/store";
import { isBlank, money, PAYMENT_LABEL, phoneDisplay, shortDate } from "@/lib/format";
import { AutoPrint, PrintNowButton } from "@/components/admin/OrderActions";

export const metadata = { title: "Invoice", robots: { index: false } };

/** A plain printable page (outside the admin panel layout, so no menu is printed). */
export default async function InvoicePage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ print?: string }> }) {
  await requireStaff();
  const [{ number }, { print }] = await Promise.all([params, searchParams]);
  const n = /^\d{1,9}$/.test(number) ? Number(number) : 0;
  const [order, s] = await Promise.all([
    n ? db.order.findUnique({ where: { number: n }, include: { items: true } }) : null,
    getSettings(),
  ]);
  if (!order) notFound();
  const sym = s.currencySymbol;
  const state = order.status === "CANCELLED" ? "Cancelled" : order.paymentStatus === "PAID" ? "Paid" : order.paymentStatus === "REFUNDED" ? "Refunded" : "To pay on delivery";
  const seller = [
    !isBlank(s.address) && `${s.address}${isBlank(s.city) ? "" : `, ${s.city}`}`,
    !isBlank(s.phone) && phoneDisplay(s.phone),
    s.email,
    s.tradeLicence && `Trade licence: ${s.tradeLicence}`,
    s.vatTrn && `VAT TRN: ${s.vatTrn}`,
  ].filter(Boolean) as string[];
  const cell = "border-b border-line py-2.5";
  return (
    <div lang="en" dir="ltr" className="admin-ltr min-h-screen bg-white text-ink">
      {print === "1" && <AutoPrint />}
      <div className="mx-auto max-w-[760px] p-6 sm:p-10 print:p-0">
        <div className="mb-6 flex items-center justify-between print:hidden">
          <Link href={`/admin/orders/${order.number}`} className="text-[12px] font-semibold text-orange-deep">← Order</Link>
          <PrintNowButton />
        </div>
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-6">
          <div className="flex gap-3">
            <Image src="/brand/logo-mark.png" alt="" width={34} height={42} loading="eager" className="h-[42px] w-auto" />
            <div className="text-[12px] leading-relaxed">
              <b className="block text-[16px]">{s.legalName || s.storeName || "Maallzon"}</b>
              {seller.map((l) => <span key={l} className="block text-muted">{l}</span>)}
            </div>
          </div>
          <div className="text-right text-[12px] leading-relaxed">
            <h1 className="text-[22px] font-bold">Invoice</h1>
            <span className="block">No. <b>MZ-{order.number}</b></span>
            <span className="block">Date: {shortDate(order.createdAt)}</span>
            <span className="block">Status: <b>{state}</b></span>
          </div>
        </header>
        <section className="grid grid-cols-2 gap-6 py-6 text-[13px]">
          <div>
            <p className="text-[11px] text-muted">Deliver to</p>
            <b className="block">{order.name}</b>
            {phoneDisplay(order.phone)}<br />{order.street}{order.apartment ? `, ${order.apartment}` : ""}<br />{order.city}
            {order.email && <><br />{order.email}</>}
          </div>
          <div className="text-right"><p className="text-[11px] text-muted">Payment</p><b>{PAYMENT_LABEL[order.paymentMethod] ?? order.paymentMethod}</b></div>
        </section>
        <table className="w-full text-[13px] [&_td+td]:whitespace-nowrap [&_td+td]:pl-3 [&_th+th]:pl-3">
          <thead><tr className="text-left text-[11px] text-muted"><th className={`${cell} font-medium`}>Product</th><th className={`${cell} text-right font-medium`}>Price</th><th className={`${cell} text-right font-medium`}>Qty</th><th className={`${cell} text-right font-medium`}>Total</th></tr></thead>
          <tbody>
            {order.items.map((i) => (
              <tr key={i.id} className="break-inside-avoid">
                <td className={cell}><bdi>{i.name}</bdi>{i.variant && i.variant !== "Single can" ? ` · ${i.variant}` : ""}<span className="block text-[11px] text-muted">{i.sku}</span></td>
                <td className={`${cell} text-right`}>{money(i.priceCents, sym)}</td>
                <td className={`${cell} text-right`}>{i.qty}</td>
                <td className={`${cell} text-right`}>{money(i.priceCents * i.qty, sym)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="ml-auto mt-4 max-w-[280px] space-y-1.5 text-[13px]">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{money(order.subtotalCents, sym)}</dd></div>
          {order.discountCents > 0 && <div className="flex justify-between"><dt className="text-muted">Discount{order.promoCode ? ` (${order.promoCode})` : ""}</dt><dd>−{money(order.discountCents, sym)}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{order.deliveryCents ? money(order.deliveryCents, sym) : "Free"}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 text-[16px] font-bold"><dt>Total</dt><dd>{money(order.totalCents, sym)}</dd></div>
        </dl>
      </div>
    </div>
  );
}
