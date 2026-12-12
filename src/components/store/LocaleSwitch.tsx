"use client";

import { useTransition } from "react";
import { Globe } from "lucide-react";
import { setCurrency, setLanguage } from "@/app/actions/locale";
import { useLocale } from "@/components/LocaleProvider";

/** Language (English / العربية) and display currency (AED / USD) pickers. */
export function LocaleSwitch({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const { lang, cur } = useLocale();
  const [pending, start] = useTransition();
  const seg = (on: boolean) =>
    `rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${on
      ? tone === "dark" ? "bg-white text-ink" : "bg-ink text-white"
      : tone === "dark" ? "text-white/80 hover:text-white" : "text-muted hover:text-ink"}`;
  const wrap = `flex items-center gap-0.5 rounded-full p-0.5 ${tone === "dark" ? "bg-white/10" : "bg-[#F1ECE7]"}`;
  return (
    <div className={`flex items-center gap-2 ${pending ? "opacity-60" : ""}`}>
      <Globe size={14} className={tone === "dark" ? "text-white/70" : "text-muted"} aria-hidden="true" />
      <div className={wrap} role="group" aria-label="Language">
        <button type="button" lang="en" className={seg(lang === "en")} aria-pressed={lang === "en"} onClick={() => start(() => setLanguage("en"))}>EN</button>
        <button type="button" lang="ar" className={seg(lang === "ar")} aria-pressed={lang === "ar"} onClick={() => start(() => setLanguage("ar"))}>العربية</button>
      </div>
      <div className={wrap} role="group" aria-label="Currency">
        <button type="button" className={seg(cur === "AED")} aria-pressed={cur === "AED"} onClick={() => start(() => setCurrency("AED"))}>AED</button>
        <button type="button" className={seg(cur === "USD")} aria-pressed={cur === "USD"} onClick={() => start(() => setCurrency("USD"))}>USD $</button>
      </div>
    </div>
  );
}
