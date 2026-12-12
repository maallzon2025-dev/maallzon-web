"use client";

import { useActionState, useState } from "react";
import { Star } from "lucide-react";
import { addReview } from "@/app/actions/review";
import { useT } from "@/components/LocaleProvider";

export function ReviewForm({ productId, signedIn }: { productId: string; signedIn: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [state, action, pending] = useActionState(addReview, null);
  if (state?.ok) return <p className="text-[13px] font-semibold text-success">{t(state.message)}</p>;
  if (!open) return <button onClick={() => setOpen(true)} className="btn btn-outline btn-sm">{t("Write a review")}</button>;
  return (
    <form action={action} className="mt-4 w-full space-y-3 rounded-2xl bg-cream p-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating} />
      <div className="flex gap-1" role="radiogroup" aria-label={t("Rating")}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={n === rating} aria-label={n === 1 ? t("1 star") : t("{n} stars", { n })} onClick={() => setRating(n)}>
            <Star size={22} className={n <= rating ? "fill-[#F5A524] text-[#F5A524]" : "text-line-2"} />
          </button>
        ))}
      </div>
      {!signedIn && <input name="name" required placeholder={t("Your name")} className="field" />}
      <textarea name="text" required rows={3} placeholder={t("What did you think?")} className="field" />
      {state && !state.ok && <p className="text-[12px] text-danger">{t(state.message)}</p>}
      <div className="flex gap-2">
        <button disabled={pending} className="btn btn-primary btn-sm">{t("Post review")}</button>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost btn-sm">{t("Cancel")}</button>
      </div>
    </form>
  );
}
