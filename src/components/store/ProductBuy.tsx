"use client";

import Link from "next/link";
import { createContext, useContext, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import { addToCart, toggleFavorite } from "@/app/actions/cart";
import { useMoney, useT } from "@/components/LocaleProvider";
import { LOW_STOCK_SHOWN } from "@/lib/stock";
import type { Vars } from "@/lib/i18n";

type V = { id: string; group: string; name: string; priceCents: number; stock: number };
// what addToCart answers (see actions/cart.ts); kept loose so both sides can change independently
type AddResult = { ok: boolean; error?: string; vars?: Vars; added?: number; capped?: boolean };
type Msg = { ok: boolean; text: string; vars?: Vars };

// The chosen pack (undefined = the base product, i.e. the single unit), shared with the gallery's discount badge.
const PackCtx = createContext<[string | undefined, (id: string | undefined) => void] | null>(null);

export function PackScope({ initial, children }: { initial?: string; children: React.ReactNode }) {
  const state = useState<string | undefined>(initial);
  return <PackCtx.Provider value={state}>{children}</PackCtx.Provider>;
}

/** Shows its children (the photo's "−18%" badge) only while the single unit is chosen: packs have their own price. */
export function SingleOnly({ children }: { children: React.ReactNode }) {
  const ctx = useContext(PackCtx);
  return ctx?.[0] ? null : <>{children}</>;
}

export function ProductBuy({
  productId, basePrice, baseOld, stock, variants, optionName, optionBase, fav, isOpen = true, children,
}: { optionName: string; optionBase: string; children?: React.ReactNode; productId: string; basePrice: number; baseOld: number | null; stock: number; variants: V[]; fav: boolean; isOpen?: boolean }) {
  const t = useT();
  const fmt = useMoney();
  const router = useRouter();
  // the base product is the single unit; a stored "Single can" pack only gives that first pill its name
  const allPacks = variants.filter((v) => v.group === "Pack");
  const singleName = allPacks.find((v) => v.name === "Single can")?.name;
  const packs = allPacks.filter((v) => v.name !== "Single can");
  const ctx = useContext(PackCtx);
  const local = useState<string | undefined>(undefined);
  const [pack, setPack] = ctx ?? local;
  const [qty, setQty] = useState(1);
  const [isFav, setFav] = useState(fav);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Msg | null>(null);

  const chosen = packs.find((p) => p.id === pack);
  const price = chosen ? chosen.priceCents : basePrice;
  const left = chosen ? chosen.stock : stock;
  const off = !chosen && baseOld && baseOld > price ? Math.round((1 - price / baseOld) * 100) : 0;
  const maxQty = Math.min(left, 99);
  const canBuy = isOpen && left > 0;

  function choose(id: string | undefined) {
    setPack(id);
    setQty(1);
    setMsg(null);
  }

  function add(go: boolean) {
    start(async () => {
      const r: AddResult = await addToCart(productId, chosen?.id, qty);
      if (!r.ok) return setMsg({ ok: false, text: r.error ?? "Could not add", vars: r.vars });
      if (go) return router.push("/checkout");
      setMsg(r.capped && r.added
        ? { ok: true, text: "Added {n} — that's all we have in stock.", vars: { n: r.added } }
        : { ok: true, text: "Added to your cart" });
    });
  }

  const stepper = (w: string) => (
    <div className="flex h-12 items-center rounded-full border border-line-2 bg-white">
      <button type="button" aria-label={t("Less")} disabled={!canBuy || qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))} className={`grid h-12 ${w} place-items-center disabled:opacity-30`}><Minus size={15} /></button>
      <span className="w-7 text-center text-[14px] font-semibold" aria-live="polite">{qty}</span>
      <button type="button" aria-label={t("More")} disabled={!canBuy || qty >= maxQty} onClick={() => setQty((q) => Math.min(maxQty, q + 1))} className={`grid h-12 ${w} place-items-center disabled:opacity-30`}><Plus size={15} /></button>
    </div>
  );

  const note = msg && (
    <>
      {msg.ok && <Check size={14} className="shrink-0" />} {t(msg.text, msg.vars)}
      {msg.ok && <Link href="/cart" className="ms-1 underline">{t("View cart")}</Link>}
    </>
  );

  return (
    <div>
      <p className="mt-4 flex flex-wrap items-center gap-3">
        <span className="price text-[44px] leading-none">{fmt(price)}</span>
        {off > 0 && baseOld && <span className="text-[16px] text-muted line-through">{fmt(baseOld)}</span>}
        {off > 0 && <span className="tag tag-success">{t("You save {n}%", { n: off })}</span>}
      </p>
      {children}
      {packs.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-[12px] font-semibold">{t(optionName)}</p>
          <div className="flex flex-wrap gap-2">
            {[{ id: undefined, name: optionBase || singleName || "Single" }, ...packs].map((p) => (
              <button key={p.id ?? "single"} type="button" aria-pressed={p.id === pack} onClick={() => choose(p.id)} className={`rounded-xl border-[1.5px] px-4 py-2.5 text-[13px] font-semibold ${p.id === pack ? "border-orange bg-peach text-ink" : "border-line-2 bg-white hover:border-ink"}`}>
                {t(p.name)}
              </button>
            ))}
          </div>
        </div>
      )}
      {/* phones (design): quantity + "Add to cart · price" fixed at the bottom */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 md:hidden">
        {msg && <p role="status" className={`mb-2 flex flex-wrap items-center justify-center gap-1 text-center text-[12px] font-semibold ${msg.ok ? "text-success" : "text-danger"}`}>{note}</p>}
        <div className="flex items-center gap-3">
          {stepper("w-10")}
          <button disabled={pending || !canBuy} onClick={() => add(false)} className="btn btn-primary h-12 flex-1 whitespace-nowrap !px-4 text-[14px]">
            {!isOpen ? t("Closed for orders") : left <= 0 ? t("Out of stock") : t("Add to cart · {price}", { price: fmt(price * qty) })}
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3 max-md:hidden">
        {stepper("w-11")}
        <button disabled={pending || !canBuy} onClick={() => add(false)} className="btn btn-primary h-12 !px-8">
          <ShoppingBag size={16} /> {t("Add to cart")}
        </button>
        <button disabled={pending || !canBuy} onClick={() => add(true)} className="btn btn-dark h-12 !px-8">{t("Buy now")}</button>
        <button
          type="button"
          aria-label={t("Favorite")}
          aria-pressed={isFav}
          onClick={() => start(async () => { setFav(!isFav); await toggleFavorite(productId); })}
          className="grid h-12 w-12 place-items-center rounded-full border border-line-2 bg-white"
        >
          <Heart size={18} className={isFav ? "fill-orange text-orange" : ""} />
        </button>
      </div>
      {!isOpen ? (
        <p className="mt-3 flex items-center gap-2 text-[12px] font-medium text-danger">
          <span className="h-2 w-2 rounded-full bg-danger" /> {t("We're closed for orders right now — back soon!")}
        </p>
      ) : (
        <p className={`mt-3 flex items-center gap-2 text-[12px] font-medium ${left > 0 ? "text-success" : "text-danger"}`}>
          <span className={`h-2 w-2 rounded-full ${left > 0 ? "bg-success" : "bg-danger"}`} />
          {left > LOW_STOCK_SHOWN ? t("In stock — ready to ship") : left > 0 ? t("Only {n} left", { n: left }) : t("Out of stock")}
        </p>
      )}
      {msg && <p role="status" className={`mt-2 flex flex-wrap items-center gap-1.5 text-[13px] font-medium max-md:hidden ${msg.ok ? "text-success" : "text-danger"}`}>{note}</p>}
    </div>
  );
}
