"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { CUR_COOKIE, LANG_COOKIE } from "@/lib/i18n";

const YEAR = 60 * 60 * 24 * 365;

export async function setLanguage(lang: string) {
  (await cookies()).set(LANG_COOKIE, lang === "ar" ? "ar" : "en", { path: "/", maxAge: YEAR, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function setCurrency(cur: string) {
  (await cookies()).set(CUR_COOKIE, cur === "USD" ? "USD" : "AED", { path: "/", maxAge: YEAR, sameSite: "lax" });
  revalidatePath("/", "layout");
}
