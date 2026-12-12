"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Banknote, CreditCard, Lock } from "lucide-react";
import { placeOrder } from "@/app/actions/order";

type Zone = { id: string; name: string; time: string; fee: number; freeOver: number | null; pickup: boolean };

export function CheckoutForm(props: {
  symbol: string;
  isOpen: boolean;
  items: { key: string; name: string; image: string; tint: string; qty: number; total: number }[];
  subtotal: number;
  discount: number;
  promoLabel: string | null;
  freeShipPromo: boolean;
  zones: Zone[];
  payments: { cod: boolean; card: boolean; online: boolean };
  defaults: { name: string; phone: string; email: string; city: string; street: string; apartment: string };
  storeAddress: string;
}) {
  const { symbol, items, subtotal, discount, zones, payments } = props;
  const [state, action, pending] = useActionState(placeOrder, null);
  const defaults = { ...props.defaults, note: "", ...(state?.values ?? {}) };
  const [zoneId, setZoneId] = useState(zones[0]?.id ?? "");
  const firstPay = payments.cod ? "COD" : payments.card ? "CARD_ON_DELIVERY" : "ONLINE";
  const [pay, setPay] = useState(firstPay);
  const zone = zones.find((z) => z.id === zoneId);
  const fee = !zone || props.freeShipPromo || (zone.freeOver != null && subtotal >= zone.freeOver) ? 0 : zone.fee;
  const total = Math.max(0, subtotal - discount + fee);
  const m = (c: number) => `${symbol}${(c / 100).toFixed(2)}`;

  const num = (n: number) => <span className="grid h-6 w-6 place-items-center rounded-full bg-orange text-[12px] font-bold text-white">{n}</span>;

  const payOptions = [
    { v: "COD", on: payments.cod, icon: Banknote, t: "Cash on delivery", s: "Pay the courier" },
    { v: "CARD_ON_DELIVERY", on: payments.card, icon: CreditCard, t: "Card on delivery", s: "Courier brings a terminal" },
    { v: "ONLINE", on: payments.online, icon: Lock, t: "Pay online", s: payments.online ? "Visa or Mastercard" : "Coming soon" },
  ];

  return (
    <form key={JSON.stringify(state?.values ?? {})} action={action} className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <h1 className="display text-[44px] max-md:hidden">Checkout</h1>
        {!props.isOpen && <p className="rounded-xl bg-danger-soft p-4 text-[13px] font-semibold text-danger">We&apos;re closed for orders right now — back soon!</p>}

        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-3 text-[16px] font-bold">{num(1)} Contact details</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="label" htmlFor="name">Full name</label><input id="name" name="name" required defaultValue={defaults.name} autoComplete="name" className="field field-cream" /></div>
            <div><label className="label" htmlFor="phone">Phone</label><input id="phone" name="phone" required type="tel" defaultValue={defaults.phone} autoComplete="tel" placeholder="+___ __ ___ ____" className="field field-cream" /></div>
            <div><label className="label" htmlFor="email">Email (for the receipt)</label><input id="email" name="email" type="email" defaultValue={defaults.email} autoComplete="email" className="field field-cream" /></div>
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-3 text-[16px] font-bold">{num(2)} Delivery address</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="label" htmlFor="city">City</label><input id="city" name="city" required defaultValue={defaults.city} placeholder="City" autoComplete="address-level2" className="field field-cream" /></div>
            <div><label className="label" htmlFor="street">Street and house</label><input id="street" name="street" required={!zone?.pickup} defaultValue={defaults.street} placeholder="Street, building number" autoComplete="street-address" className="field field-cream" /></div>
            <div><label className="label" htmlFor="apartment">Apartment / floor</label><input id="apartment" name="apartment" defaultValue={defaults.apartment} placeholder="Optional" className="field field-cream" /></div>
          </div>
          <label className="label mt-3" htmlFor="note">Note for the courier</label>
          <textarea id="note" name="note" rows={3} defaultValue={defaults.note} placeholder="Entrance code, landmark, best time to call..." className="field field-cream" />
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-3 text-[16px] font-bold">{num(3)} Delivery method</h2>
          <div className="space-y-2.5">
            {zones.map((z) => (
              <label key={z.id} className={`flex cursor-pointer items-center gap-4 rounded-xl border-[1.5px] p-4 ${zoneId === z.id ? "border-orange bg-[#FFF8F3]" : "border-line-2"}`}>
                <input type="radio" name="zone" value={z.id} checked={zoneId === z.id} onChange={() => setZoneId(z.id)} className="h-4 w-4" />
                <span className="flex-1">
                  <b className="block text-[13px]">{z.name}</b>
                  <span className="text-[11px] text-muted">{z.pickup ? props.storeAddress : (z.time && !z.time.includes("[") ? `${z.time} · to your door` : "Delivered to your door")}</span>
                </span>
                <b className="text-[13px]">{z.fee === 0 ? "Free" : z.freeOver != null && subtotal >= z.freeOver ? <span className="text-success">Free</span> : m(z.fee)}</b>
              </label>
            ))}
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-3 text-[16px] font-bold">{num(4)} Payment</h2>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {payOptions.map((o) => (
              <label key={o.v} className={`relative rounded-xl border-[1.5px] p-4 ${!o.on ? "cursor-not-allowed opacity-50" : "cursor-pointer"} ${pay === o.v ? "border-orange bg-[#FFF8F3]" : "border-line-2"}`}>
                <input type="radio" name="payment" value={o.v} disabled={!o.on} checked={pay === o.v} onChange={() => setPay(o.v)} className="absolute right-4 top-4 h-4 w-4" />
                <o.icon size={18} className="text-orange-deep" />
                <b className="mt-2 block text-[13px]">{o.t}</b>
                <span className="text-[11px] text-muted">{o.s}</span>
              </label>
            ))}
          </div>
        </section>
      </div>

      <aside className="card h-fit p-6 lg:sticky lg:top-4 lg:mt-[60px]">
        <h2 className="display text-[28px]">Order summary</h2>
        <ul className="mt-4 space-y-3 border-b border-line pb-4">
          {items.map((i) => (
            <li key={i.key} className="flex items-center gap-3">
              <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-lg" style={{ background: i.tint }}>
                <Image src={i.image} alt="" width={44} height={44} className="h-10 w-auto object-contain" />
                <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-ink text-[10px] font-bold text-white">{i.qty}</span>
              </span>
              <span className="flex-1 text-[12px]">{i.name}</span>
              <b className="text-[13px]">{m(i.total)}</b>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-b border-line py-4 text-[13px]">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="font-semibold">{m(subtotal)}</dd></div>
          {props.promoLabel && <div className="flex justify-between text-success"><dt>{props.promoLabel}</dt><dd className="font-semibold">{discount ? `−${m(discount)}` : ""}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="font-semibold">{fee ? m(fee) : "Free"}</dd></div>
        </dl>
        <div className="flex items-center justify-between py-4">
          <span className="font-bold">Total</span>
          <span className="price text-[36px]">{m(total)}</span>
        </div>
        {state?.error && <p role="alert" className="mb-3 rounded-lg bg-danger-soft p-3 text-[12px] font-medium text-danger max-md:hidden">{state.error}</p>}
        {/* .btn sets display, so the phone-hiding class goes on a wrapper */}
        <div className="max-md:hidden">
          <button disabled={pending || !props.isOpen} className="btn btn-primary h-12 w-full text-[15px]">
            {pending ? "Placing order…" : `Place order · ${m(total)}`}
          </button>
        </div>
        <p className="mt-3 text-center text-[11px] text-muted max-md:hidden">
          By placing your order you agree to our <Link href="/about#terms" className="text-orange-deep underline">Terms</Link> and <Link href="/about#privacy" className="text-orange-deep underline">Privacy policy</Link>.
        </p>
      </aside>

      {/* phones (design): place-order button fixed at the bottom */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white px-4 pb-[calc(10px+env(safe-area-inset-bottom))] pt-3 md:hidden">
        {state?.error && <p role="alert" className="mb-2 rounded-lg bg-danger-soft p-2.5 text-[12px] font-medium text-danger">{state.error}</p>}
        <button disabled={pending || !props.isOpen} className="btn btn-primary h-12 w-full text-[15px]">
          {pending ? "Placing order…" : `Place order · ${m(total)}`}
        </button>
        <p className="mt-2 text-center text-[10.5px] text-muted">
          By ordering you agree to our <Link href="/about#terms" className="underline">Terms</Link> and <Link href="/about#privacy" className="underline">Privacy policy</Link>.
        </p>
      </div>
    </form>
  );
}
