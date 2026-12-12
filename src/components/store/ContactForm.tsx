"use client";

import { useActionState } from "react";
import { sendContact } from "@/app/actions/site";
import { useT } from "@/components/LocaleProvider";

export function ContactForm() {
  const t = useT();
  const [state, action, pending] = useActionState(sendContact, null);
  if (state?.ok) return <p className="mt-6 rounded-xl bg-success-soft p-4 text-[14px] font-semibold text-success">{t(state.message)}</p>;
  return (
    <form action={action} className="mt-5 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="c-name">{t("Name")}</label><input id="c-name" name="name" required placeholder={t("Your name")} className="field field-cream" /></div>
        <div><label className="label" htmlFor="c-email">{t("Email or phone")}</label><input id="c-email" name="email" required placeholder={t("How can we reach you?")} className="field field-cream" /></div>
      </div>
      <div>
        <label className="label" htmlFor="c-topic">{t("Topic")}</label>
        <select id="c-topic" name="topic" className="field field-cream">
          {/* the submitted topic stays in English for the admin inbox */}
          {["Question about an order", "Bulk order", "Product request", "Other"].map((o) => <option key={o} value={o}>{t(o)}</option>)}
        </select>
      </div>
      <div><label className="label" htmlFor="c-msg">{t("Message")}</label><textarea id="c-msg" name="message" required rows={4} placeholder={t("Write your message...")} className="field field-cream" /></div>
      {state && !state.ok && <p className="text-[13px] text-danger">{t(state.message)}</p>}
      <button disabled={pending} className="btn btn-primary">{t("Send message")}</button>
    </form>
  );
}
