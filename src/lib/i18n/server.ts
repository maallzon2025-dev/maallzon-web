import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { getSettings } from "@/lib/store";
import { CUR_COOKIE, LANG_COOKIE, makeMoney, makeT, type Locale } from "./index";

/** The shopper's language and display currency, from cookies (cached per request). */
export const getLocale = cache(async (): Promise<Locale> => {
  const [c, s] = await Promise.all([cookies(), getSettings()]);
  return {
    lang: c.get(LANG_COOKIE)?.value === "ar" ? "ar" : "en",
    cur: c.get(CUR_COOKIE)?.value === "USD" ? "USD" : "AED",
    rate: s.usdRate,
    symbol: s.currencySymbol,
  };
});

export async function getT() {
  return makeT((await getLocale()).lang);
}

export async function getMoney() {
  return makeMoney(await getLocale());
}
