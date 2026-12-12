"use client";

import { useActionState } from "react";
import { subscribe, requestProduct } from "@/app/actions/site";
import { useT } from "@/components/LocaleProvider";

export function NewsletterForm() {
  const t = useT();
  const [state, action, pending] = useActionState(subscribe, null);
  return (
    <form action={action} className="mt-5">
      <label htmlFor="nl-email" className="label">{t("Email address")}</label>
      <div className="flex gap-2">
        <input id="nl-email" name="email" type="email" required placeholder="you@example.com" className="field field-cream !rounded-full flex-1" />
        <button disabled={pending} className="btn btn-primary">{t("Subscribe")}</button>
      </div>
      {state && <p className={`mt-2 text-[13px] ${state.ok ? "text-success" : "text-danger"}`}>{t(state.message)}</p>}
    </form>
  );
}

export function RequestProductForm({ initial }: { initial: string }) {
  const t = useT();
  const [state, action, pending] = useActionState(requestProduct, null);
  if (state?.ok) return <p className="text-[14px] font-semibold text-volt">{t(state.message)}</p>;
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="what" value={initial} />
      <input name="email" type="email" placeholder={t("Your email (optional)")} className="field !w-56 !rounded-full !py-2 !text-[13px]" />
      <button disabled={pending} className="btn bg-white text-ink btn-sm">{t("Request a product")}</button>
      {state && !state.ok && <p className="w-full text-[12px] text-red-300">{t(state.message)}</p>}
    </form>
  );
}
