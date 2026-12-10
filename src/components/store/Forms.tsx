"use client";

import { useActionState } from "react";
import { subscribe, requestProduct } from "@/app/actions/site";

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribe, null);
  return (
    <form action={action} className="mt-5">
      <label htmlFor="nl-email" className="label">Email address</label>
      <div className="flex gap-2">
        <input id="nl-email" name="email" type="email" required placeholder="you@example.com" className="field field-cream !rounded-full flex-1" />
        <button disabled={pending} className="btn btn-primary">Subscribe</button>
      </div>
      {state && <p className={`mt-2 text-[13px] ${state.ok ? "text-success" : "text-danger"}`}>{state.message}</p>}
    </form>
  );
}

export function RequestProductForm({ initial }: { initial: string }) {
  const [state, action, pending] = useActionState(requestProduct, null);
  if (state?.ok) return <p className="text-[14px] font-semibold text-volt">{state.message}</p>;
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="what" value={initial} />
      <input name="email" type="email" placeholder="Your email (optional)" className="field !w-56 !rounded-full !py-2 !text-[13px]" />
      <button disabled={pending} className="btn bg-white text-ink btn-sm">Request a product</button>
      {state && !state.ok && <p className="w-full text-[12px] text-red-300">{state.message}</p>}
    </form>
  );
}
