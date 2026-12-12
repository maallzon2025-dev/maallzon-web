// Store-front languages and display currencies. Shared by server and client code.
import { money } from "@/lib/format";
import { AR } from "./ar";

export type Lang = "en" | "ar";
export type Cur = "AED" | "USD";
export const LANG_COOKIE = "mz_lang";
export const CUR_COOKIE = "mz_cur";

export type Locale = { lang: Lang; cur: Cur; rate: number; symbol: string };

export type Vars = Record<string, string | number>;
export type T = (s: string, vars?: Vars) => string;

/**
 * Translate an English UI string. Keys are the English text itself; a missing
 * Arabic entry falls back to English. `{name}` placeholders are filled from `vars`.
 */
export function translate(lang: Lang, s: string, vars?: Vars) {
  let out = lang === "ar" ? AR[s] ?? s : s;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  return out;
}

export function makeT(lang: Lang): T {
  return (s, vars) => translate(lang, s, vars);
}

/** Formats store amounts (stored in AED cents) in the shopper's chosen currency. */
export function makeMoney(l: Pick<Locale, "cur" | "rate" | "symbol"> & { lang?: Lang }) {
  const fmt = (cents: number) => (l.cur === "USD" ? money(Math.round(cents / (l.rate || 3.6725)), "$") : money(cents, l.symbol));
  // in Arabic text, isolate the amount so "$6.81" doesn't get reordered to "6.81$"
  return l.lang === "ar" ? (cents: number) => `\u2066${fmt(cents)}\u2069` : fmt;
}
