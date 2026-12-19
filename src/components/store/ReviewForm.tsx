"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { addReview } from "@/app/actions/review";
import { useT } from "@/components/LocaleProvider";

/** Signed-in shoppers write (or edit) their one review; guests get a sign-in link that brings them back. */
export function ReviewForm({ productId, signedIn, signInHref, mine }: {
  productId: string; signedIn: boolean; signInHref: string; mine?: { rating: number; text: string } | null;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(mine?.rating ?? 5);
  const [text, setText] = useState(mine?.text ?? "");
  const [state, action, pending] = useActionState(addReview, null);
  if (!signedIn) return <Link href={signInHref} className="btn btn-outline btn-sm">{t("Sign in to write a review")}</Link>;
  if (state?.ok) return <p role="status" className="text-[13px] font-semibold text-success">{t(state.message)}</p>;
  if (!open) return <button onClick={() => setOpen(true)} className="btn btn-outline btn-sm">{mine ? t("Edit your review") : t("Write a review")}</button>;
  return (
    <form action={action} className="mt-4 w-full space-y-3 rounded-2xl bg-cream p-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating} />
      <div className="-ms-1.5 flex" role="radiogroup" aria-label={t("Rating")}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={n === rating} aria-label={n === 1 ? t("1 star") : t("{n} stars", { n })} onClick={() => setRating(n)} className="p-1.5">
            <Star size={24} className={n <= rating ? "fill-[#F5A524] text-[#F5A524]" : "text-line-2"} />
          </button>
        ))}
      </div>
      {/* controlled, so a validation error does not wipe what was typed */}
      <textarea name="text" required minLength={3} maxLength={2000} rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("What did you think?")} className="field" dir="auto" />
      {state && !state.ok && <p role="alert" className="text-[12px] text-danger">{t(state.message)}</p>}
      <div className="flex gap-2">
        <button disabled={pending} className="btn btn-primary btn-sm">{mine ? t("Update review") : t("Post review")}</button>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost btn-sm">{t("Cancel")}</button>
      </div>
    </form>
  );
}
