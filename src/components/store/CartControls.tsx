"use client";

import { useActionState, useTransition } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useT } from "@/components/LocaleProvider";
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

/** applyPromo returns "Code X applied"; other messages are fixed texts from checkPromo/computeTotals. */
function promoMessage(t: (s: string, v?: Record<string, string>) => string, msg: string) {
  const m = msg.match(/^Code (\S+) applied$/);
  return m ? t("Code {code} applied", { code: m[1] }) : t(msg);
}

export function PromoForm({ current, error }: { current: string | null; error: string | null }) {
  const t = useT();
  const [state, action, pending] = useActionState(applyPromo, null);
  const [rp, start] = useTransition();
  return (
    <div>
      <form action={action}>
        <label htmlFor="promo" className="label">{t("Promo code")}</label>
        <div className="flex gap-2">
          <input id="promo" name="code" defaultValue={current ?? ""} placeholder={t("Enter code")} className="field field-cream flex-1 uppercase" />
          {current ? (
            <button type="button" disabled={rp} onClick={() => start(() => removePromo())} className="btn btn-outline !rounded-xl !px-4">{t("Remove")}</button>
          ) : (
            <button disabled={pending} className="btn btn-outline !rounded-xl !px-4">{t("Apply")}</button>
          )}
        </div>
      </form>
      {(state?.message || error) && (
        <p className={`mt-1.5 text-[12px] ${state && !state.ok ? "text-danger" : error ? "text-danger" : "text-success"}`}>{promoMessage(t, state?.message || error || "")}</p>
      )}
    </div>
  );
}

export function QuickAdd({ id }: { id: string }) {
  const t = useT();
  const [pending, start] = useTransition();
  return (
    <button
      aria-label={t("Add to cart")}
      disabled={pending}
      onClick={() => start(async () => { await addToCart(id); })}
      className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-orange-deep text-white hover:bg-[#a93f00]"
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
      {t("Clear")}
    </button>
  );
}
