"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { register, signIn } from "@/app/actions/auth";
import { useT } from "@/components/LocaleProvider";

function PasswordField({ name, label, autoComplete, extra }: { name: string; label: string; autoComplete: string; extra?: React.ReactNode }) {
  const t = useT();
  const [show, setShow] = useState(false);
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label className="label" htmlFor={name}>{label}</label>
        {extra}
      </div>
      <div className="relative">
        <input id={name} name={name} type={show ? "text" : "password"} required autoComplete={autoComplete} className="field pe-11" />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? t("Hide password") : t("Show password")} className="absolute end-3 top-1/2 -translate-y-1/2 text-muted">
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  );
}

export function SignInForm({ next, staff = false }: { next?: string; staff?: boolean }) {
  const t = useT();
  const [state, action, pending] = useActionState(signIn, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      {staff && <input type="hidden" name="staff" value="1" />}
      <div>
        <label className="label" htmlFor="email">{t("Email")}</label>
        <input id="email" name="email" type="email" required autoComplete="email" defaultValue={state?.email} placeholder="you@example.com" className="field" />
      </div>
      <PasswordField
        name="password"
        label={t("Password")}
        autoComplete="current-password"
        extra={!staff && <Link href="/about?topic=account#contact" className="py-2 text-[13px] font-semibold text-orange-deep underline">{t("Forgot password? Contact us")}</Link>}
      />
      {!staff && (
        <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="remember" defaultChecked className="h-4 w-4" /> {t("Keep me signed in")}</label>
      )}
      {state?.error && <p role="alert" className="rounded-lg bg-danger-soft p-3 text-[13px] text-danger">{t(state.error)}</p>}
      <button disabled={pending} className="btn btn-primary h-12 w-full text-[15px]">{pending ? t("Signing in…") : t("Sign in")}</button>
      {/* admin is English-only */}
      {staff && <p className="text-center text-[12px] text-muted">Forgot your password? Ask the store owner to reset it.</p>}
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const t = useT();
  const [state, action, pending] = useActionState(register, null);
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const strength = Math.min(4, [pw.length >= 8, /[A-Z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length);
  const v = state?.values;
  const signinHref = `/signin${next ? `?next=${encodeURIComponent(next)}` : ""}`;
  return (
    // the key re-applies the echoed values after a server error (React resets uncontrolled fields)
    <form key={state ? JSON.stringify(state) : "init"} action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label className="label" htmlFor="name">{t("Full name")}</label>
        <input id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" defaultValue={v?.name} placeholder={t("First and last name")} className="field" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="phone">{t("Phone")}</label>
          <input id="phone" name="phone" type="tel" maxLength={30} autoComplete="tel" defaultValue={v?.phone} placeholder="+___ __ ___ ____" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="email">{t("Email")}</label>
          <input id="email" name="email" type="email" required autoComplete="email" defaultValue={state?.email} placeholder="you@example.com" className="field" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="password">{t("Password")}</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className="field" />
        <div className="mt-2 flex items-center gap-2">
          <div className="grid flex-1 grid-cols-4 gap-1">
            {[0, 1, 2, 3].map((i) => <span key={i} className={`h-1 rounded-full ${i < strength ? (strength >= 3 ? "bg-success" : "bg-orange") : "bg-line-2"}`} />)}
          </div>
          <span className="text-[11px] text-muted">{pw ? (strength >= 3 ? t("Strong password") : t("Add numbers or symbols")) : t("At least 8 characters")}</span>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="confirm">{t("Confirm password")}</label>
        <input id="confirm" name="confirm" type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="field" />
      </div>
      <label className="flex items-start gap-2 text-[12px]">
        <input type="checkbox" name="terms" required className="mt-0.5 h-4 w-4" />
        <span>{t("I agree to the")} <Link href="/terms" className="text-orange-deep underline">{t("Terms")}</Link> {t("and")} <Link href="/privacy" className="text-orange-deep underline">{t("Privacy policy")}</Link></span>
      </label>
      <label className="flex items-center gap-2 text-[12px]"><input type="checkbox" name="newsletter" defaultChecked={v?.newsletter === "on"} className="h-4 w-4" /> {t("Send me deals and new products by email")}</label>
      {state?.error && (
        <div role="alert" className="rounded-lg bg-danger-soft p-3 text-[13px] text-danger">
          {t(state.error)}
          {state.error.startsWith("An account with this email") && <> <Link href={signinHref} className="font-semibold underline">{t("Sign in")}</Link></>}
        </div>
      )}
      <button disabled={pending} className="btn btn-primary h-12 w-full text-[15px]">{pending ? t("Creating…") : t("Create my account")}</button>
    </form>
  );
}
