"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check, Heart, ShoppingBag } from "lucide-react";
import { addToCart, toggleFavorite } from "@/app/actions/cart";

export function AddButton({ id, disabled, label = "Add", compact }: { id: string; disabled?: boolean; label?: string; compact?: boolean }) {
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
      className={`btn btn-primary btn-sm shrink-0 !gap-1 !py-2 !text-[12px] ${compact ? "!px-2.5 sm:!px-3" : "!px-3"}`}
      aria-label="Add to cart"
    >
      {done ? <Check size={14} /> : <ShoppingBag size={13} />}
      {/* icon-only on phones in tight cards; aria-label still names the action */}
      <span className={compact ? "hidden sm:inline" : undefined}>{done ? "Added" : label}</span>
    </button>
  );
}

export function FavButton({ id, active }: { id: string; active: boolean }) {
  const [, start] = useTransition();
  const [on, setOn] = useOptimistic(active);
  return (
    <button
      type="button"
      aria-label={on ? "Remove from favorites" : "Add to favorites"}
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
