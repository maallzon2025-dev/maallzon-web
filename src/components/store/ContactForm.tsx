"use client";

import { useActionState } from "react";
import { sendContact } from "@/app/actions/site";

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContact, null);
  if (state?.ok) return <p className="mt-6 rounded-xl bg-success-soft p-4 text-[14px] font-semibold text-success">{state.message}</p>;
  return (
    <form action={action} className="mt-5 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="c-name">Name</label><input id="c-name" name="name" required placeholder="Your name" className="field field-cream" /></div>
        <div><label className="label" htmlFor="c-email">Email or phone</label><input id="c-email" name="email" required placeholder="How can we reach you?" className="field field-cream" /></div>
      </div>
      <div>
        <label className="label" htmlFor="c-topic">Topic</label>
        <select id="c-topic" name="topic" className="field field-cream">
          <option>Question about an order</option>
          <option>Bulk order</option>
          <option>Product request</option>
          <option>Other</option>
        </select>
      </div>
      <div><label className="label" htmlFor="c-msg">Message</label><textarea id="c-msg" name="message" required rows={4} placeholder="Write your message..." className="field field-cream" /></div>
      {state && !state.ok && <p className="text-[13px] text-danger">{state.message}</p>}
      <button disabled={pending} className="btn btn-primary">Send message</button>
    </form>
  );
}
