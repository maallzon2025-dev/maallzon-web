"use client";

import { useActionState } from "react";
import { sendContact } from "@/app/actions/site";
import { useT } from "@/components/LocaleProvider";

/** Keep in step with CONTACT_TOPICS in app/actions/site.ts (the stored topic stays in English for the admin inbox). */
const TOPICS = ["Question about an order", "Bulk order", "Product request", "Account or password", "Other"];

export function ContactForm({ topic }: { topic?: string }) {
  const t = useT();
  const [state, action, pending] = useActionState(sendContact, null);
  if (state?.ok) return <p role="status" className="mt-6 rounded-xl bg-success-soft p-4 text-[14px] font-semibold text-success">{t(state.message)}</p>;
  // after a rejected send, the typed values come back from the server so nothing is lost
  const v = state?.values;
  return (
    <form key={v ? JSON.stringify(v) : "new"} action={action} className="mt-5 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="c-name">{t("Name")}</label><input id="c-name" name="name" required maxLength={100} autoComplete="name" defaultValue={v?.name} placeholder={t("Your name")} className="field field-cream" /></div>
        <div><label className="label" htmlFor="c-email">{t("Email or phone")}</label><input id="c-email" name="email" required maxLength={200} autoComplete="email" defaultValue={v?.email} placeholder={t("How can we reach you?")} className="field field-cream" /></div>
      </div>
      <div>
        <label className="label" htmlFor="c-topic">{t("Topic")}</label>
        <select id="c-topic" name="topic" defaultValue={v?.topic || (topic && TOPICS.includes(topic) ? topic : TOPICS[0])} className="field field-cream">
          {TOPICS.map((o) => <option key={o} value={o}>{t(o)}</option>)}
        </select>
      </div>
      <div><label className="label" htmlFor="c-msg">{t("Message")}</label><textarea id="c-msg" name="message" required minLength={5} maxLength={4000} rows={4} defaultValue={v?.message} placeholder={t("Write your message...")} className="field field-cream" /></div>
      {/* honeypot for bots: hidden from people and screen readers */}
      <div aria-hidden="true" className="sr-only">
        <label htmlFor="c-website">Website</label><input id="c-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {state && !state.ok && <p role="alert" className="text-[13px] text-danger">{t(state.message)}</p>}
      <button disabled={pending} className="btn btn-primary">{pending ? t("Sending…") : t("Send message")}</button>
    </form>
  );
}
