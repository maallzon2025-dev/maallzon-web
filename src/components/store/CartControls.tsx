"use client";

import { useActionState, useState, useTransition } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useMoney, useT } from "@/components/LocaleProvider";
import { addToCart, applyPromo, clearCart, removeFromCart, removePromo, setCartQty, toggleFavorite } from "@/app/actions/cart";

export function QtyStepper({ k, qty, max }: { k: string; qty: number; max: number }) {
  const t = useT();
  const [pending, start] = useTransition();
  return (
    <div className={`flex h-10 items-center rounded-full border border-line-2 bg-white ${pending ? "opacity-60" : ""}`}>
      <button aria-label={t("Less")} disabled={pending} onClick={() => start(() => setCartQty(k, qty - 1))} className="grid h-10 w-9 place-items-center"><Minus size={14} /></button>
      <span className="w-6 text-center text-[13px] font-semibold">{qty}</span>
      <button aria-label={t("More")} disabled={pending || qty >= max} onClick={() => start(() => setCartQty(k, qty + 1))} className="grid h-10 w-9 place-items-center disabled:opacity-30"><Plus size={14} /></button>
    </div>
  );
}

export function LineActions({ k, productId, isFav }: { k: string; productId: string; isFav: boolean }) {
  const t = useT();
  const [pending, start] = useTransition();
  return (
    <div className="mt-1.5 flex gap-4 text-[11px] font-semibold">
      <button
        disabled={pending}
        onClick={() => start(async () => { if (!isFav) await toggleFavorite(productId); await removeFromCart(k); })}
        className="whitespace-nowrap text-orange-deep hover:underline"
      >
        {t("Save for later")}
      </button>
      <button disabled={pending} onClick={() => start(() => removeFromCart(k))} className="flex items-center gap-1 text-muted hover:text-ink">
        <Trash2 size={12} /> {t("Remove")}
      </button>
    </div>
  );
}

/** Takes a product that can't be bought any more out of the cart. */
export function RemoveGone({ k }: { k: string }) {
  const t = useT();
  const [pending, start] = useTransition();
  return <button type="button" disabled={pending} onClick={() => start(() => removeFromCart(k))} className="font-semibold underline">{t("Remove")}</button>;
}

/** `error` is the saved code's problem (from computeTotals); `minCents` fills its {amount}. */
export function PromoForm({ current, error, minCents }: { current: string | null; error: string | null; minCents: number | null }) {
  const t = useT();
  const fmt = useMoney();
  const [state, action, pending] = useActionState(applyPromo, null);
  const [rp, start] = useTransition();
  return (
    <div>
      <form action={action}>
        <label htmlFor="promo" className="label">{t("Promo code")}</label>
        <div className="flex gap-2">
          <input id="promo" name="code" key={state?.code ?? current ?? ""} defaultValue={state?.code || current || ""} maxLength={30} placeholder={t("Enter code")} className="field field-cream flex-1 uppercase" />
          {current ? (
            <button type="button" disabled={rp} onClick={() => start(() => removePromo())} className="btn btn-outline !rounded-xl !px-4">{t("Remove")}</button>
          ) : (
            <button disabled={pending} className="btn btn-outline !rounded-xl !px-4">{t("Apply")}</button>
          )}
        </div>
      </form>
      {state?.message && !state.ok ? (
        <p role="alert" className="mt-1.5 text-[12px] text-danger">{t(state.message, state.vars)}</p>
      ) : error ? (
        <p role="alert" className="mt-1.5 text-[12px] text-danger">{t(error, { amount: fmt(minCents ?? 0) })}</p>
      ) : state?.message ? (
        <p role="status" className="mt-1.5 text-[12px] text-success">{t(state.message, state.vars)}</p>
      ) : null}
    </div>
  );
}

export function QuickAdd({ id }: { id: string }) {
  const t = useT();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <button
      aria-label={t("Add to cart")}
      title={error || undefined}
      disabled={pending || !!error}
      onClick={() => start(async () => { const r = await addToCart(id); if (!r.ok) setError(t(r.error, r.vars)); })}
      className="grid disabled:opacity-50 h-9 w-9 shrink-0 place-items-center rounded-xl bg-orange-deep text-white hover:bg-[#a93f00]"
    >
      <Plus size={16} />
    </button>
  );
}

export function ClearCartButton() {
  const t = useT();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => { if (confirm(t("Remove everything from your cart?"))) start(() => clearCart()); }} className="px-2 text-[14px] font-semibold text-orange-deep">
      {t("Clear cart")}
    </button>
  );
}
