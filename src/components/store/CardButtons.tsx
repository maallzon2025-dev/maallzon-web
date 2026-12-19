"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { Check, Heart, ShoppingBag, Plus } from "lucide-react";
import { addToCart, toggleFavorite } from "@/app/actions/cart";
import { useT } from "@/components/LocaleProvider";
import type { Vars } from "@/lib/i18n";

// what addToCart answers (see actions/cart.ts)
type AddResult = { ok: boolean; error?: string; vars?: Vars; added?: number; capped?: boolean };

export function AddButton({ id, disabled, label = "Add", compact }: { id: string; disabled?: boolean; label?: string; compact?: boolean }) {
  const t = useT();
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  // a short note above the button when nothing (or less) could be added
  const [note, setNote] = useState<{ text: string; vars?: Vars } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function flash(set: () => void, clear: () => void, ms: number) {
    clearTimeout(timer.current);
    set();
    timer.current = setTimeout(clear, ms);
  }

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        disabled={disabled || pending}
        onClick={() =>
          start(async () => {
            const r: AddResult = await addToCart(id);
            if (!r.ok) return flash(() => { setDone(false); setNote({ text: r.error ?? "Could not add", vars: r.vars }); }, () => setNote(null), 2500);
            if (r.capped && r.added) return flash(() => { setDone(true); setNote({ text: "Added {n} — that's all we have in stock.", vars: { n: r.added! } }); }, () => { setDone(false); setNote(null); }, 2500);
            flash(() => { setNote(null); setDone(true); }, () => setDone(false), 1200);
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
      <span role="status" aria-live="polite" className={note ? "absolute bottom-full end-0 z-20 mb-2 w-max max-w-[160px] rounded-lg bg-ink px-2.5 py-1.5 text-start text-[11px] font-semibold leading-snug text-white shadow-lg" : "sr-only"}>
        {note ? t(note.text, note.vars) : done ? t("Added") : ""}
      </span>
    </span>
  );
}

/** size "md" (cards): a 32 px circle with a 40 px tap area around it; "lg" (photo overlay): a 40 px circle. */
export function FavButton({ id, active, size = "md" }: { id: string; active: boolean; size?: "md" | "lg" }) {
  const t = useT();
  const [, start] = useTransition();
  const [on, setOn] = useOptimistic(active);
  const lg = size === "lg";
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
      className={`group/fav grid place-items-center ${lg ? "h-10 w-10 rounded-full bg-white shadow-sm" : "-m-1 h-10 w-10"}`}
    >
      <span className={lg ? "contents" : "grid h-8 w-8 place-items-center rounded-full bg-white shadow-sm transition-transform group-hover/fav:scale-105"}>
        <Heart size={lg ? 18 : 15} className={on ? "fill-orange text-orange" : "text-ink"} />
      </span>
    </button>
  );
}
