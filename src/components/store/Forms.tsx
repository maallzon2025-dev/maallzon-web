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
      {/* a searched text is sent as is; without one the shopper types what they want */}
      {initial ? <input type="hidden" name="what" value={initial} /> : <input name="what" required minLength={2} maxLength={300} aria-label={t("What are you looking for?")} placeholder={t("What are you looking for?")} className="field !w-64 max-w-full !rounded-full !py-2 md:!text-[13px] !text-ink placeholder:text-muted" />}
      <input name="email" maxLength={200} aria-label={t("Email or phone (optional)")} placeholder={t("Email or phone (optional)")} className="field !w-64 max-w-full !rounded-full !py-2 md:!text-[13px] !text-ink placeholder:text-muted" />
      <button disabled={pending} className="btn bg-white text-ink btn-sm">{t("Request a product")}</button>
      {state && !state.ok && <p className="w-full text-[12px] text-red-300">{t(state.message)}</p>}
    </form>
  );
}
