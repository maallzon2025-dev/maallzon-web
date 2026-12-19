/** Store currency: UAE dirham. Admin > Settings can change it; this is the fallback. */
export const DEFAULT_SYMBOL = "AED ";

export function money(cents: number, symbol = DEFAULT_SYMBOL) {
  const sign = cents < 0 ? "−" : "";
  return `${sign}${symbol}${(Math.abs(cents) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function percentOff(price: number, old?: number | null) {
  if (!old || old <= price) return 0;
  return Math.round((1 - price / old) * 100);
}

export function orderNo(n: number) {
  // left-to-right isolate keeps "#MZ-10482" in order inside Arabic text
  return `\u2066#MZ-${n}\u2069`;
}

/** The shop runs on UAE time (UTC+4, no daylight saving), whatever time zone the server is in. */
export const STORE_TZ = "Asia/Dubai";
const UAE_OFFSET_MS = 4 * 60 * 60 * 1000;

function dateLocale(lang?: string) {
  return lang === "ar" ? "ar-AE-u-nu-latn" : "en-GB";
}

/** "14 Dec 2026" in UAE time (Arabic month names when lang is "ar"). */
export function shortDate(d: Date, lang?: string) {
  return d.toLocaleDateString(dateLocale(lang), { day: "numeric", month: "short", year: "numeric", timeZone: STORE_TZ });
}

/** "14 Dec" in UAE time. */
export function dayMonth(d: Date, lang?: string) {
  return d.toLocaleDateString(dateLocale(lang), { day: "numeric", month: "short", timeZone: STORE_TZ });
}

/** "23:53" in UAE time. */
export function timeOf(d: Date) {
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: STORE_TZ });
}

/** "14 Dec, 23:53" in UAE time. */
export function dateTime(d: Date, lang?: string) {
  return `${dayMonth(d, lang)}, ${timeOf(d)}`;
}

/** Midnight (start of the day) in UAE time for the given moment, `daysAgo` days back. */
export function uaeDayStart(d: Date = new Date(), daysAgo = 0) {
  const local = new Date(d.getTime() + UAE_OFFSET_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - daysAgo) - UAE_OFFSET_MS);
}

/** Calendar day key "YYYY-MM-DD" in UAE time (for grouping by day). */
export function uaeDayKey(d: Date) {
  return new Date(d.getTime() + UAE_OFFSET_MS).toISOString().slice(0, 10);
}

/** "YYYY-MM-DD HH:mm" in UAE time (CSV exports). */
export function uaeStamp(d: Date) {
  return new Date(d.getTime() + UAE_OFFSET_MS).toISOString().slice(0, 16).replace("T", " ");
}

/** English count with the right noun form: plural(1, "order") = "1 order", plural(3, "order") = "3 orders". */
export function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

/** Digits only; Arabic-Indic and Persian digits are turned into 0-9 first. */
export function toLatinDigits(s: string) {
  return s.replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06f0));
}

/**
 * A phone number in international digits-only form (no +): "050 123 4567", "+971 50 123 4567",
 * "00971501234567" and "971501234567" all give "971501234567". Other countries keep their code.
 */
export function phoneIntl(phone: string) {
  let d = toLatinDigits(phone).replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0") && d.length === 10) d = "971" + d.slice(1);
  else if (d.length === 9 && d.startsWith("5")) d = "971" + d;
  return d;
}

/** True for a UAE mobile number (05X XXX XXXX in any common format). */
export function isUaeMobile(phone: string) {
  return /^9715\d{8}$/.test(phoneIntl(phone));
}

/** "+971 50 123 4567" for UAE numbers, "+<digits>" for others: the form to show and store. */
export function phoneDisplay(phone: string) {
  const d = phoneIntl(phone);
  const m = d.match(/^971(\d{2})(\d{3})(\d{4})$/);
  if (m) return `+971 ${m[1]} ${m[2]} ${m[3]}`;
  return d ? `+${d}` : "";
}

/** tel: link target, e.g. "tel:+971501234567". */
export function telHref(phone: string) {
  return `tel:+${phoneIntl(phone)}`;
}

/** wa.me link target (digits only), e.g. "https://wa.me/971501234567". */
export function waHref(phone: string, text?: string) {
  return `https://wa.me/${phoneIntl(phone)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** Same phone? Compares the international digits (so 050… matches +971 50…). */
export function samePhone(a: string, b: string) {
  const x = phoneIntl(a);
  const y = phoneIntl(b);
  return x.length >= 8 && x === y;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-");
}

export const STATUS_LABEL: Record<string, string> = {
  PLACED: "New",
  CONFIRMED: "Confirmed",
  PACKING: "Packing",
  ON_THE_WAY: "On the way",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const STATUS_TAG: Record<string, string> = {
  PLACED: "tag-info",
  CONFIRMED: "tag-dark",
  PACKING: "tag-peach",
  ON_THE_WAY: "tag-peach",
  DELIVERED: "tag-success",
  CANCELLED: "tag-danger",
};

export const PAYMENT_LABEL: Record<string, string> = {
  COD: "Cash on delivery",
  CARD_ON_DELIVERY: "Card on delivery",
  ONLINE: "Pay online",
};

/** Empty or a "[PLACEHOLDER]" left from the template: such text is hidden on the store. */
export function isBlank(s?: string | null) {
  return !s || !s.trim() || /\[[^\]]*\]/.test(s);
}

/** The seven emirates, offered as the delivery area at checkout. */
export const EMIRATES = ["Abu Dhabi", "Dubai", "Sharjah", "Ajman", "Umm Al Quwain", "Ras Al Khaimah", "Fujairah"] as const;
