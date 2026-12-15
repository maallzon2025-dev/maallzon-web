"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import { addToCart, toggleFavorite } from "@/app/actions/cart";
import { useMoney, useT } from "@/components/LocaleProvider";

type V = { id: string; group: string; name: string; priceCents: number; stock: number };

export function ProductBuy({
  productId, basePrice, baseOld, stock, variants, fav, children,
}: { children?: React.ReactNode; productId: string; basePrice: number; baseOld: number | null; stock: number; variants: V[]; fav: boolean }) {
  const t = useT();
  const fmt = useMoney();
  const router = useRouter();
  const sizes = variants.filter((v) => v.group === "Size");
  const packs = variants.filter((v) => v.group === "Pack");
  const [size, setSize] = useState(sizes.at(-1)?.id);
  const [pack, setPack] = useState(packs[0]?.id);
  const [qty, setQty] = useState(1);
  const [isFav, setFav] = useState(fav);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const chosen = packs.find((p) => p.id === pack);
  const price = chosen ? chosen.priceCents : basePrice;
  const left = chosen ? chosen.stock : stock;
  const off = !chosen || chosen === packs[0] ? (baseOld && baseOld > price ? Math.round((1 - price / baseOld) * 100) : 0) : 0;

  function add(go: boolean) {
    start(async () => {
      const r = await addToCart(productId, pack, qty);
      if (!r.ok) return setMsg({ ok: false, text: r.error ?? "Could not add" });
      if (go) router.push("/checkout");
      else setMsg({ ok: true, text: "Added to your cart" });
    });
  }

  return (
    <div>
      <p className="mt-4 flex flex-wrap items-center gap-3">
        <span className="price text-[44px] leading-none">{fmt(price)}</span>
        {off > 0 && baseOld && <span className="text-[16px] text-muted line-through">{fmt(baseOld)}</span>}
        {off > 0 && <span className="tag tag-success">{t("You save {n}%", { n: off })}</span>}
      </p>
      {children}
      {sizes.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-[12px] font-semibold">{t("Size")}</p>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => (
              <button key={s.id} type="button" onClick={() => setSize(s.id)} className={`rounded-xl border-[1.5px] px-4 py-2.5 text-[13px] font-semibold ${s.id === size ? "border-ink bg-ink text-white" : "border-line-2 bg-white hover:border-ink"}`}>
                {t(s.name)}
              </button>
            ))}
          </div>
        </div>
      )}
      {packs.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-[12px] font-semibold">{t("Pack")}</p>
          <div className="flex flex-wrap gap-2">
            {packs.map((p) => (
              <button key={p.id} type="button" onClick={() => { setPack(p.id); setQty(1); }} className={`rounded-xl border-[1.5px] px-4 py-2.5 text-[13px] font-semibold ${p.id === pack ? "border-orange bg-peach text-ink" : "border-line-2 bg-white hover:border-ink"}`}>
                {t(p.name)}
              </button>
            ))}
          </div>
        </div>
      )}
      {/* phones (design): quantity + "Add to cart · price" fixed at the bottom */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 md:hidden">
        {msg && (
          <p className={`mb-2 flex items-center justify-center gap-1.5 text-[12px] font-semibold ${msg.ok ? "text-success" : "text-danger"}`}>
            {msg.ok && <Check size={14} />} {t(msg.text)}
            {msg.ok && <Link href="/cart" className="ms-1 underline">{t("View cart")}</Link>}
          </p>
        )}
        <div className="flex items-center gap-3">
          <div className="flex h-12 items-center rounded-full border border-line-2 bg-white">
            <button type="button" aria-label={t("Less")} onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-12 w-10 place-items-center"><Minus size={15} /></button>
            <span className="w-6 text-center text-[14px] font-semibold">{qty}</span>
            <button type="button" aria-label={t("More")} onClick={() => setQty((q) => Math.min(Math.max(left, 1), 99, q + 1))} className="grid h-12 w-10 place-items-center"><Plus size={15} /></button>
          </div>
          <button disabled={pending || left <= 0} onClick={() => add(false)} className="btn btn-primary h-12 flex-1 whitespace-nowrap !px-4 text-[14px]">
            {left <= 0 ? t("Out of stock") : t("Add to cart · {price}", { price: fmt(price * qty) })}
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3 max-md:hidden">
        <div className="flex h-12 items-center rounded-full border border-line-2 bg-white">
          <button type="button" aria-label={t("Less")} onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-12 w-11 place-items-center"><Minus size={15} /></button>
          <span className="w-8 text-center text-[14px] font-semibold" aria-live="polite">{qty}</span>
          <button type="button" aria-label={t("More")} onClick={() => setQty((q) => Math.min(Math.max(left, 1), 99, q + 1))} className="grid h-12 w-11 place-items-center"><Plus size={15} /></button>
        </div>
        <button disabled={pending || left <= 0} onClick={() => add(false)} className="btn btn-primary h-12 !px-8">
          <ShoppingBag size={16} /> {t("Add to cart")}
        </button>
        <button disabled={pending || left <= 0} onClick={() => add(true)} className="btn btn-dark h-12 !px-8">{t("Buy now")}</button>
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
      <p className={`mt-3 flex items-center gap-2 text-[12px] font-medium ${left > 0 ? "text-success" : "text-danger"}`}>
        <span className={`h-2 w-2 rounded-full ${left > 0 ? "bg-success" : "bg-danger"}`} />
        {left > 10 ? t("In stock — ready to ship") : left > 0 ? t("Only {n} left", { n: left }) : t("Out of stock")}
      </p>
      {msg && (
        <p className={`mt-2 flex items-center gap-1.5 text-[13px] font-medium max-md:hidden ${msg.ok ? "text-success" : "text-danger"}`}>
          {msg.ok && <Check size={14} />} {t(msg.text)}
          {msg.ok && <Link href="/cart" className="ms-2 underline">{t("View cart")}</Link>}
        </p>
      )}
    </div>
  );
}
