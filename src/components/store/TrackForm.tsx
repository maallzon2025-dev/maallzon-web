"use client";

import { useActionState } from "react";
import { trackOrder } from "@/app/actions/order";

export function TrackForm() {
  const [state, action, pending] = useActionState(trackOrder, null);
  return (
    <form action={action} className="space-y-3">
      <div><label className="label" htmlFor="number">Order number</label><input id="number" name="number" required placeholder="MZ-10482" className="field field-cream" /></div>
      <div><label className="label" htmlFor="contact">Phone or email</label><input id="contact" name="contact" required className="field field-cream" /></div>
      {state?.error && <p className="text-[13px] text-danger">{state.error}</p>}
      <button disabled={pending} className="btn btn-primary w-full">Track order</button>
    </form>
  );
}
