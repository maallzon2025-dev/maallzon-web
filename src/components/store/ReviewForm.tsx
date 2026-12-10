"use client";

import { useActionState, useState } from "react";
import { Star } from "lucide-react";
import { addReview } from "@/app/actions/review";

export function ReviewForm({ productId, signedIn }: { productId: string; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [state, action, pending] = useActionState(addReview, null);
  if (state?.ok) return <p className="text-[13px] font-semibold text-success">{state.message}</p>;
  if (!open) return <button onClick={() => setOpen(true)} className="btn btn-outline btn-sm">Write a review</button>;
  return (
    <form action={action} className="mt-4 w-full space-y-3 rounded-2xl bg-cream p-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating} />
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={n === rating} aria-label={`${n} stars`} onClick={() => setRating(n)}>
            <Star size={22} className={n <= rating ? "fill-[#F5A524] text-[#F5A524]" : "text-line-2"} />
          </button>
        ))}
      </div>
      {!signedIn && <input name="name" required placeholder="Your name" className="field" />}
      <textarea name="text" required rows={3} placeholder="What did you think?" className="field" />
      {state && !state.ok && <p className="text-[12px] text-danger">{state.message}</p>}
      <div className="flex gap-2">
        <button disabled={pending} className="btn btn-primary btn-sm">Post review</button>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost btn-sm">Cancel</button>
      </div>
    </form>
  );
}
