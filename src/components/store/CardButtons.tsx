"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check, Heart, ShoppingBag, Plus } from "lucide-react";
import { addToCart, toggleFavorite } from "@/app/actions/cart";
import { useT } from "@/components/LocaleProvider";

export function AddButton({ id, disabled, label = "Add", compact }: { id: string; disabled?: boolean; label?: string; compact?: boolean }) {
  const t = useT();
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      disabled={disabled || pending}
      onClick={() =>
        start(async () => {
          const r = await addToCart(id);
          if (r.ok) {
            setDone(true);
            setTimeout(() => setDone(false), 1200);
          }
        })
      }
      className={`btn btn-primary btn-sm shrink-0 !gap-1 !text-[12px] ${compact ? "h-10 w-10 !rounded-full !p-0 md:h-auto md:w-auto md:!rounded-full md:!px-3 md:!py-2" : "!px-3 !py-2"}`}
      aria-label={t("Add to cart")}
    >
      {/* phones (design): round "+" button; from md: bag icon + label */}
      {compact && <span className="md:hidden">{done ? <Check size={18} /> : <Plus size={20} strokeWidth={2.5} />}</span>}
      <span className={compact ? "hidden items-center gap-1 md:inline-flex" : "inline-flex items-center gap-1"}>
        {done ? <Check size={14} /> : <ShoppingBag size={13} />}
        {done ? t("Added") : t(label)}
      </span>
    </button>
  );
}

export function FavButton({ id, active }: { id: string; active: boolean }) {
  const t = useT();
  const [, start] = useTransition();
  const [on, setOn] = useOptimistic(active);
  return (
    <button
      type="button"
      aria-label={on ? t("Remove from favorites") : t("Add to favorites")}
      aria-pressed={on}
      onClick={() =>
        start(async () => {
          setOn(!on);
          await toggleFavorite(id);
        })
      }
      className="grid h-8 w-8 place-items-center rounded-full bg-white shadow-sm transition-transform hover:scale-105"
    >
      <Heart size={15} className={on ? "fill-orange text-orange" : "text-ink"} />
    </button>
  );
}
