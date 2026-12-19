"use client";

import { useActionState, useState } from "react";
import { EMIRATES, money } from "@/lib/format";
import type { T } from "@/lib/i18n";
import { useLocale, useMoney, useT } from "@/components/LocaleProvider";
import Image from "next/image";
import Link from "next/link";
import { Banknote, CreditCard, Lock } from "lucide-react";
import { placeOrder } from "@/app/actions/order";

/** Order errors that carry names or codes; everything else is a fixed text from placeOrder. */
function orderError(t: T, msg: string) {
  let m = msg.match(/^Only (\d+) left of (.+)\.$/);
  if (m) return t("Only {n} left of {name}.", { n: m[1], name: m[2] });
  m = msg.match(/^Promo code (\S+) has just been used up\. Please remove it and try again\.$/);
  if (m) return t("Promo code {code} has just been used up. Please remove it and try again.", { code: m[1] });
  return t(msg);
}

/** Promo labels from computeTotals: "Promo CODE (−10%)", "Promo CODE (free delivery)", "Promo CODE". */
function promoText(t: T, label: string) {
  const m = label.match(/^Promo (\S+)(?: \((?:−(\d+)%|(free delivery))\))?$/);
  if (!m) return label;
  if (m[2]) return t("Promo {code} (−{n}%)", { code: m[1], n: m[2] });
  if (m[3]) return t("Promo {code} (free delivery)", { code: m[1] });
  return t("Promo {code}", { code: m[1] });
}

export function CheckoutForm(props: {
  isOpen: boolean;
  items: { key: string; name: string; image: string; tint: string; qty: number; total: number }[];
  subtotal: number;
  discount: number;
  promoLabel: string | null;
  freeShipPromo: boolean;
  /** first-order / one-per-customer code of a guest: checked by phone when the order is placed */
  promoCheckedLater: boolean;
  promoError: string | null;
  promoMinCents: number | null;
  delivery: { fee: number; freeOver: number | null; time: string };
  payments: { cod: boolean; card: boolean; online: boolean };
  defaults: { name: string; phone: string; city: string; street: string };
}) {
  const { items, subtotal, discount, delivery, payments } = props;
  const t = useT();
  const m = useMoney();
  const { cur } = useLocale();
  const [state, action, pending] = useActionState(placeOrder, null);
  const defaults = { ...props.defaults, ...(state?.values ?? {}) };
  const firstPay = payments.cod ? "COD" : payments.card ? "CARD_ON_DELIVERY" : "ONLINE";
  const [pay, setPay] = useState(firstPay);
  const fee = props.freeShipPromo || (delivery.freeOver != null && subtotal >= delivery.freeOver) ? 0 : delivery.fee;
  const total = Math.max(0, subtotal - discount + fee);

  const num = (n: number) => <span className="grid h-6 w-6 place-items-center rounded-full bg-orange text-[12px] font-bold text-white">{n}</span>;

  const payOptions = [
    { v: "COD", on: payments.cod, icon: Banknote, t: t("Cash on delivery"), s: t("Pay the courier") },
    { v: "CARD_ON_DELIVERY", on: payments.card, icon: CreditCard, t: t("Card on delivery"), s: t("Courier brings a terminal") },
    { v: "ONLINE", on: payments.online, icon: Lock, t: t("Pay online"), s: payments.online ? t("Visa or Mastercard") : t("Coming soon") },
  ];

  return (
    <form key={JSON.stringify(state?.values ?? {})} action={action} className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <input type="hidden" name="shownTotal" value={total} />
      <div className="space-y-4">
        <h1 className="display text-[44px] max-md:hidden">{t("Checkout")}</h1>
        {!props.isOpen && <p className="rounded-xl bg-danger-soft p-4 text-[13px] font-semibold text-danger">{t("We're closed for orders right now — back soon!")}</p>}

        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-3 text-[16px] font-bold">{num(1)} {t("Your details")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor="name">{t("Name")}</label><input id="name" name="name" required defaultValue={defaults.name} autoComplete="name" placeholder={t("Your name")} className="field field-cream" /></div>
            <div><label className="label" htmlFor="phone">{t("Phone number")}</label><input id="phone" name="phone" required type="tel" defaultValue={defaults.phone} autoComplete="tel" placeholder="+971 __ ___ ____" className="field field-cream" /></div>
          </div>
          <label className="label mt-3" htmlFor="city">{t("Emirate")}</label>
          <select id="city" name="city" required defaultValue={(EMIRATES as readonly string[]).includes(defaults.city) ? defaults.city : ""} className="field field-cream">
            <option value="" disabled>{t("Choose your emirate")}</option>
            {EMIRATES.map((e) => <option key={e} value={e}>{t(e)}</option>)}
          </select>
          <label className="label mt-3" htmlFor="street">{t("Address")}</label>
          <textarea id="street" name="street" required rows={3} defaultValue={defaults.street} autoComplete="street-address" placeholder={t("Area, street, building, flat number, landmark...")} className="field field-cream" />
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-3 text-[16px] font-bold">{num(2)} {t("Payment")}</h2>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {payOptions.map((o) => (
              <label key={o.v} className={`relative rounded-xl border-[1.5px] p-4 ${!o.on ? "cursor-not-allowed opacity-50" : "cursor-pointer"} ${pay === o.v ? "border-orange bg-[#FFF8F3]" : "border-line-2"}`}>
                <input type="radio" name="payment" value={o.v} disabled={!o.on} checked={pay === o.v} onChange={() => setPay(o.v)} className="absolute end-4 top-4 h-4 w-4" />
                <o.icon size={18} className="text-orange-deep" />
                <b className="mt-2 block text-[13px]">{o.t}</b>
                <span className="text-[11px] text-muted">{o.s}</span>
              </label>
            ))}
          </div>
        </section>
      </div>

      <aside className="card h-fit p-6 lg:sticky lg:top-4 lg:mt-[60px]">
        <h2 className="display text-[28px]">{t("Order summary")}</h2>
        <ul className="mt-4 space-y-3 border-b border-line pb-4">
          {items.map((i) => (
            <li key={i.key} className="flex items-center gap-3">
              <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-line bg-white">
                <Image src={i.image} alt="" width={44} height={44} className="h-10 w-auto object-contain" />
                <span className="absolute -end-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-ink text-[10px] font-bold text-white">{i.qty}</span>
              </span>
              <span className="flex-1 text-[12px]">{i.name}</span>
              <b className="text-[13px]">{m(i.total)}</b>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-b border-line py-4 text-[13px]">
          <div className="flex justify-between"><dt className="text-muted">{t("Subtotal")}</dt><dd className="font-semibold">{m(subtotal)}</dd></div>
          {props.promoLabel && <div className="flex justify-between text-success"><dt>{promoText(t, props.promoLabel)}</dt><dd className="font-semibold">{discount ? `−${m(discount)}` : ""}</dd></div>}
          {props.promoLabel && props.promoCheckedLater && <p className="text-[11px] text-muted">{t("We check this code against your phone number when you place the order.")}</p>}
          {props.promoError && <p role="alert" className="text-[12px] text-danger">{t(props.promoError, { amount: m(props.promoMinCents ?? 0) })}</p>}
          <div className="flex justify-between gap-3"><dt className="text-muted">{t("Delivery")}{delivery.time && <span dir="auto"> · {t(delivery.time)}</span>}</dt><dd className="font-semibold">{fee ? m(fee) : t("Free")}</dd></div>
        </dl>
        <div className="flex items-center justify-between py-4">
          <span className="font-bold">{t("Total")}</span>
          <span className="price text-[36px]">{m(total)}</span>
        </div>
        {cur === "USD" && <p className="-mt-2 mb-3 text-end text-[11px] text-muted">{t("You will be charged {amount}", { amount: money(total, "AED ") })}</p>}
        {state?.error && <p role="alert" className="mb-3 rounded-lg bg-danger-soft p-3 text-[12px] font-medium text-danger max-md:hidden">{orderError(t, state.error)}</p>}
        {/* .btn sets display, so the phone-hiding class goes on a wrapper */}
        <div className="max-md:hidden">
          <button disabled={pending || !props.isOpen} className="btn btn-primary h-12 w-full text-[15px]">
            {pending ? t("Placing order…") : t("Place order · {amount}", { amount: m(total) })}
          </button>
        </div>
        <p className="mt-3 text-center text-[11px] text-muted max-md:hidden">
          {t("By placing your order you agree to our")} <Link href="/terms" className="text-orange-deep underline">{t("Terms")}</Link> {t("and")} <Link href="/privacy" className="text-orange-deep underline">{t("Privacy policy")}</Link>.
        </p>
      </aside>

      {/* phones (design): place-order button fixed at the bottom */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white px-4 pb-[calc(10px+env(safe-area-inset-bottom))] pt-3 md:hidden">
        {state?.error && <p role="alert" className="mb-2 rounded-lg bg-danger-soft p-2.5 text-[12px] font-medium text-danger">{orderError(t, state.error)}</p>}
        <button disabled={pending || !props.isOpen} className="btn btn-primary h-12 w-full text-[15px]">
          {pending ? t("Placing order…") : t("Place order · {amount}", { amount: m(total) })}
        </button>
        <p className="mt-2 text-center text-[10.5px] text-muted">
          {t("By ordering you agree to our")} <Link href="/terms" className="underline">{t("Terms")}</Link> {t("and")} <Link href="/privacy" className="underline">{t("Privacy policy")}</Link>.
        </p>
      </div>
    </form>
  );
}
