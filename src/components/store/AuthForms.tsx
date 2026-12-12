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
      <div className="flex items-center justify-between">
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
  const [tab, setTab] = useState<"email" | "sms">("email");
  return (
    <div>
      {!staff && (
        <div className="mb-5 grid grid-cols-2 rounded-full bg-[#F1E9E1] p-1 text-[13px] font-semibold">
          <button type="button" onClick={() => setTab("email")} className={`rounded-full py-2.5 ${tab === "email" ? "bg-white shadow-sm" : "text-muted"}`}>{t("Email")}</button>
          <button type="button" onClick={() => setTab("sms")} className={`rounded-full py-2.5 ${tab === "sms" ? "bg-white shadow-sm" : "text-muted"}`}>{t("Phone (SMS code)")}</button>
        </div>
      )}
      {tab === "sms" ? (
        <div className="rounded-xl bg-white p-5 text-[13px] text-muted">
          {t("Sign-in by SMS code is coming soon. Please use your email and password for now.")}
          <button type="button" onClick={() => setTab("email")} className="mt-3 block font-semibold text-orange-deep">{t("Use email instead")} <span className="inline-block flip-rtl">→</span></button>
        </div>
      ) : (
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
            extra={!staff && <Link href="/about#contact" className="text-[11px] font-semibold text-orange-deep underline">{t("Forgot password?")}</Link>}
          />
          {!staff && (
            <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" defaultChecked className="h-4 w-4" /> {t("Keep me signed in")}</label>
          )}
          {state?.error && <p role="alert" className="rounded-lg bg-danger-soft p-3 text-[13px] text-danger">{t(state.error)}</p>}
          <button disabled={pending} className="btn btn-primary h-12 w-full text-[15px]">{pending ? t("Signing in…") : t("Sign in")}</button>
        </form>
      )}
    </div>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const t = useT();
  const [state, action, pending] = useActionState(register, null);
  const [pw, setPw] = useState("");
  const strength = Math.min(4, [pw.length >= 8, /[A-Z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label className="label" htmlFor="name">{t("Full name")}</label>
        <input id="name" name="name" required autoComplete="name" placeholder={t("First and last name")} className="field" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="phone">{t("Phone")}</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+___ __ ___ ____" className="field" />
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
        <input id="confirm" name="confirm" type="password" required autoComplete="new-password" className="field" />
      </div>
      <label className="flex items-start gap-2 text-[12px]">
        <input type="checkbox" name="terms" required className="mt-0.5 h-4 w-4" />
        <span>{t("I agree to the")} <Link href="/terms" className="text-orange-deep underline">{t("Terms")}</Link> {t("and")} <Link href="/privacy" className="text-orange-deep underline">{t("Privacy policy")}</Link></span>
      </label>
      <label className="flex items-center gap-2 text-[12px]"><input type="checkbox" name="newsletter" className="h-4 w-4" /> {t("Send me deals and new flavours by email")}</label>
      {state?.error && <p role="alert" className="rounded-lg bg-danger-soft p-3 text-[13px] text-danger">{t(state.error)}</p>}
      <button disabled={pending} className="btn btn-primary h-12 w-full text-[15px]">{pending ? t("Creating…") : t("Create my account")}</button>
    </form>
  );
}
