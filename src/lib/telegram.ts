import "server-only";
import { money, orderNo, PAYMENT_LABEL } from "@/lib/format";

/** Telegram HTML mode only needs these three escaped. */
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export type OrderNotice = {
  number: number;
  name: string;
  phone: string;
  city: string;
  street: string;
  paymentMethod: string;
  subtotalCents: number;
  discountCents: number;
  deliveryCents: number;
  totalCents: number;
  promoCode: string | null;
  items: { name: string; variant: string | null; qty: number; priceCents: number }[];
  adminUrl: string | null;
};

export function orderMessage(o: OrderNotice) {
  const lines = [
    `🛒 <b>New order ${esc(orderNo(o.number))}</b>`,
    "",
    `👤 ${esc(o.name)}`,
    `📞 ${esc(o.phone)}`,
    `📍 ${esc(o.city)}, ${esc(o.street)}`,
    `💳 ${esc(PAYMENT_LABEL[o.paymentMethod] ?? o.paymentMethod)}`,
    "",
    ...o.items.map((i) => `• ${esc(i.name)}${i.variant ? ` (${esc(i.variant)})` : ""} × ${i.qty} — ${esc(money(i.priceCents * i.qty))}`),
    "",
    `Subtotal: ${esc(money(o.subtotalCents))}`,
    ...(o.discountCents ? [`Discount${o.promoCode ? ` (${esc(o.promoCode)})` : ""}: −${esc(money(o.discountCents))}`] : []),
    `Delivery: ${o.deliveryCents ? esc(money(o.deliveryCents)) : "Free"}`,
    `<b>Total: ${esc(money(o.totalCents))}</b>`,
  ];
  if (o.adminUrl) lines.push("", `<a href="${esc(o.adminUrl)}">Open in admin</a>`);
  return lines.join("\n");
}

/** Sends one HTML message to every configured chat. No-op without env; never throws. */
async function send(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chats = (process.env.TELEGRAM_CHAT_ID ?? "").split(",").map((c) => c.trim()).filter(Boolean);
  if (!token || !chats.length) return;
  await Promise.all(
    chats.map(async (chat_id) => {
      try {
        const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id, text, parse_mode: "HTML", disable_web_page_preview: true }),
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) console.error("Telegram notify failed", res.status, (await res.text()).slice(0, 200));
      } catch (e) {
        console.error("Telegram notify failed", e);
      }
    }),
  );
}

/**
 * Sends a new-order message to the shop's Telegram chat.
 * Needs TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID (comma-separated for several chats); does nothing without them.
 * Never throws: a Telegram problem must not fail the customer's order.
 */
export async function notifyNewOrder(o: OrderNotice) {
  await send(orderMessage(o));
}

export type ContactNotice = { name: string; contact: string; topic: string; message: string; adminUrl: string | null };

export function contactMessage(m: ContactNotice) {
  const lines = [
    `✉️ <b>New message: ${esc(m.topic)}</b>`,
    "",
    `👤 ${esc(m.name)}`,
    `📞 ${m.contact ? esc(m.contact) : "No contact given"}`,
    "",
    esc(m.message.length > 1500 ? `${m.message.slice(0, 1500)}…` : m.message),
  ];
  if (m.adminUrl) lines.push("", `<a href="${esc(m.adminUrl)}">Open messages in admin</a>`);
  return lines.join("\n");
}

/** Contact-form or product-request message to the shop's Telegram chat. Same rules as notifyNewOrder: never throws. */
export async function notifyContact(m: ContactNotice) {
  try {
    await send(contactMessage(m));
  } catch (e) {
    console.error("Telegram notify failed", e);
  }
}
