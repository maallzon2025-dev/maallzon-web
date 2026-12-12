"use client";

import { createContext, useContext, useMemo } from "react";
import { makeMoney, makeT, type Locale } from "@/lib/i18n";

const Ctx = createContext<Locale>({ lang: "en", cur: "AED", rate: 3.6725, symbol: "AED " });

export function LocaleProvider({ value, children }: { value: Locale; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLocale() {
  return useContext(Ctx);
}

/** `t("English text", { vars })` in client components. */
export function useT() {
  const { lang } = useContext(Ctx);
  return useMemo(() => makeT(lang), [lang]);
}

/** Formats AED cents in the shopper's display currency. */
export function useMoney() {
  const l = useContext(Ctx);
  return useMemo(() => makeMoney(l), [l]);
}
