"use client";

import { useActionState, useTransition } from "react";
import { changePassword, deleteAddress, reorder, saveAddress, updateProfile } from "@/app/actions/auth";

function Msg({ s }: { s: { error?: string; ok?: string } | null }) {
  if (!s) return null;
  return <p className={`text-[12px] ${s.error ? "text-danger" : "text-success"}`}>{s.error ?? s.ok}</p>;
}

export function ProfileForm({ name, phone, email, alerts }: { name: string; phone: string; email: string; alerts: boolean }) {
  const [state, action, pending] = useActionState(updateProfile, null);
  return (
    <form action={action} className="space-y-3">
      <div><label className="label" htmlFor="pf-name">Full name</label><input id="pf-name" name="name" defaultValue={name} required className="field" /></div>
      <div><label className="label" htmlFor="pf-phone">Phone</label><input id="pf-phone" name="phone" defaultValue={phone} className="field" /></div>
      <div><label className="label">Email</label><input value={email} disabled className="field opacity-60" /></div>
      <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="priceDropAlerts" defaultChecked={alerts} className="h-4 w-4" /> Price-drop alerts for my favorites</label>
      <Msg s={state} />
      <button disabled={pending} className="btn btn-primary">Save profile</button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} className="space-y-3">
      <div><label className="label" htmlFor="pw-cur">Current password</label><input id="pw-cur" name="current" type="password" required autoComplete="current-password" className="field" /></div>
      <div><label className="label" htmlFor="pw-new">New password</label><input id="pw-new" name="password" type="password" required minLength={8} autoComplete="new-password" className="field" /></div>
      <Msg s={state} />
      <button disabled={pending} className="btn btn-dark">Change password</button>
    </form>
  );
}

type A = { id: string; label: string; city: string; street: string; apartment: string | null; note: string | null; isDefault: boolean };

export function AddressForm({ a }: { a?: A }) {
  const [state, action, pending] = useActionState(saveAddress, null);
  return (
    <form action={action} className="mt-3 grid gap-3 sm:grid-cols-2">
      {a && <input type="hidden" name="id" value={a.id} />}
      <div><label className="label">Label</label><input name="label" defaultValue={a?.label ?? "Home"} className="field" /></div>
      <div><label className="label">City</label><input name="city" defaultValue={a?.city} required className="field" /></div>
      <div><label className="label">Street and house</label><input name="street" defaultValue={a?.street} required className="field" /></div>
      <div><label className="label">Apartment / floor</label><input name="apartment" defaultValue={a?.apartment ?? ""} className="field" /></div>
      <label className="flex items-center gap-2 text-[13px] sm:col-span-2"><input type="checkbox" name="isDefault" defaultChecked={a?.isDefault} className="h-4 w-4" /> Use as default address</label>
      <div className="sm:col-span-2"><Msg s={state} /><button disabled={pending} className="btn btn-primary btn-sm mt-1">Save address</button></div>
    </form>
  );
}

export function DeleteAddress({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} onClick={() => { if (confirm("Delete this address?")) start(() => deleteAddress(id)); }} className="mt-2 text-[12px] font-semibold text-danger">
      Delete
    </button>
  );
}

export function ReorderButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} onClick={() => start(() => reorder(id))} className="font-semibold text-orange-deep">
      {pending ? "…" : "Reorder"}
    </button>
  );
}
