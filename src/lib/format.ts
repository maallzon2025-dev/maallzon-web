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

export function shortDate(d: Date) {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function timeOf(d: Date) {
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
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
  ONLINE: "Paid online",
};

/** Empty or a "[PLACEHOLDER]" left from the template: such text is hidden on the store. */
export function isBlank(s?: string | null) {
  return !s || !s.trim() || /\[[^\]]*\]/.test(s);
}

/** The seven emirates, offered as the delivery area at checkout. */
export const EMIRATES = ["Abu Dhabi", "Dubai", "Sharjah", "Ajman", "Umm Al Quwain", "Ras Al Khaimah", "Fujairah"] as const;
