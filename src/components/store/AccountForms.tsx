"use client";

import { useActionState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { EMIRATES } from "@/lib/format";
import { changeEmail, changePassword, deleteAddress, reorder, saveAddress, updateProfile } from "@/app/actions/auth";

function Msg({ s }: { s: { error?: string; ok?: string } | null }) {
  const t = useT();
  if (!s) return null;
  const msg = s.error ?? s.ok;
  return <p className={`text-[12px] ${s.error ? "text-danger" : "text-success"}`}>{msg && t(msg)}</p>;
}

export function ProfileForm({ name, phone, email, newsletter }: { name: string; phone: string; email: string; newsletter: boolean }) {
  const t = useT();
  const [state, action, pending] = useActionState(updateProfile, null);
  return (
    <form action={action} className="space-y-3">
      <div><label className="label" htmlFor="pf-name">{t("Full name")}</label><input id="pf-name" name="name" defaultValue={name} required minLength={2} maxLength={80} autoComplete="name" className="field" /></div>
      <div><label className="label" htmlFor="pf-phone">{t("Phone")}</label><input id="pf-phone" name="phone" type="tel" maxLength={30} autoComplete="tel" defaultValue={phone} className="field" /></div>
      <div><label className="label" htmlFor="pf-email">{t("Email")}</label><input id="pf-email" value={email} disabled className="field opacity-60" /></div>
      <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="newsletter" defaultChecked={newsletter} className="h-4 w-4" /> {t("Send me deals and new products by email")}</label>
      <Msg s={state} />
      <button disabled={pending} className="btn btn-primary">{t("Save profile")}</button>
    </form>
  );
}

export function PasswordForm() {
  const t = useT();
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} className="space-y-3">
      <div><label className="label" htmlFor="pw-cur">{t("Current password")}</label><input id="pw-cur" name="current" type="password" required autoComplete="current-password" className="field" /></div>
      <div><label className="label" htmlFor="pw-new">{t("New password")}</label><input id="pw-new" name="password" type="password" required minLength={8} maxLength={200} autoComplete="new-password" className="field" /></div>
      <div><label className="label" htmlFor="pw-conf">{t("Confirm password")}</label><input id="pw-conf" name="confirm" type="password" required minLength={8} maxLength={200} autoComplete="new-password" className="field" /></div>
      <Msg s={state} />
      <button disabled={pending} className="btn btn-dark">{t("Change password")}</button>
    </form>
  );
}

export function EmailForm({ email }: { email: string }) {
  const t = useT();
  const [state, action, pending] = useActionState(changeEmail, null);
  return (
    <form action={action} className="space-y-3">
      <div><label className="label" htmlFor="em-new">{t("New email")}</label><input id="em-new" name="email" type="email" required defaultValue={email} autoComplete="email" className="field" /></div>
      <div><label className="label" htmlFor="em-cur">{t("Current password")}</label><input id="em-cur" name="current" type="password" required autoComplete="current-password" className="field" /></div>
      <Msg s={state} />
      <button disabled={pending} className="btn btn-dark">{t("Change email")}</button>
    </form>
  );
}

type A = { id: string; label: string; city: string; street: string; apartment: string | null; note: string | null; isDefault: boolean };

export function AddressForm({ a }: { a?: A }) {
  const t = useT();
  const [state, action, pending] = useActionState(saveAddress, null);
  const v = state?.values; // what was typed, after a server-side error
  const city = v?.city ?? a?.city ?? "";
  const label = v?.label ?? a?.label ?? "";
  const uid = a?.id ?? "new";
  return (
    <form key={v ? JSON.stringify(v) : "init"} action={action} className="mt-3 grid gap-3 sm:grid-cols-2">
      {a && <input type="hidden" name="id" value={a.id} />}
      <div><label className="label" htmlFor={`ad-l-${uid}`}>{t("Label")}</label><input id={`ad-l-${uid}`} name="label" maxLength={40} defaultValue={label === "Home" ? t("Home address") : label} placeholder={t("Home address")} className="field" /></div>
      <div>
        <label className="label" htmlFor={`ad-c-${uid}`}>{t("Emirate")}</label>
        {/* same list as checkout, so a saved address can be used there as is */}
        <select id={`ad-c-${uid}`} name="city" required defaultValue={(EMIRATES as readonly string[]).includes(city) ? city : ""} className="field">
          <option value="" disabled>{t("Choose your emirate")}</option>
          {EMIRATES.map((e) => <option key={e} value={e}>{t(e)}</option>)}
        </select>
      </div>
      <div><label className="label" htmlFor={`ad-s-${uid}`}>{t("Street and house")}</label><input id={`ad-s-${uid}`} name="street" maxLength={200} defaultValue={v?.street ?? a?.street} required className="field" /></div>
      <div><label className="label" htmlFor={`ad-a-${uid}`}>{t("Apartment / floor")}</label><input id={`ad-a-${uid}`} name="apartment" maxLength={80} defaultValue={v?.apartment ?? a?.apartment ?? ""} className="field" /></div>
      <label className="flex items-center gap-2 text-[13px] sm:col-span-2"><input type="checkbox" name="isDefault" defaultChecked={v ? v.isDefault === "on" : a?.isDefault} className="h-4 w-4" /> {t("Use as default address")}</label>
      <div className="sm:col-span-2"><Msg s={state} /><button disabled={pending} className="btn btn-primary btn-sm mt-1">{t("Save address")}</button></div>
    </form>
  );
}

export function DeleteAddress({ id }: { id: string }) {
  const t = useT();
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} onClick={() => { if (confirm(t("Delete this address?"))) start(() => deleteAddress(id)); }} className="mt-2 text-[12px] font-semibold text-danger">
      {t("Delete")}
    </button>
  );
}

export function ReorderButton({ id }: { id: string }) {
  const t = useT();
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} onClick={() => start(() => reorder(id))} className="font-semibold text-orange-deep">
      {pending ? "…" : t("Reorder")}
    </button>
  );
}
