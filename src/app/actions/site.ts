"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { phoneIntl } from "@/lib/format";
import { clientIp, isLimited, recordFailure } from "@/lib/ratelimit";
import { notifyContact } from "@/lib/telegram";

export type FormState = { ok: boolean; message: string; values?: Record<string, string> } | null;

export async function subscribe(_: FormState, form: FormData): Promise<FormState> {
  const email = z.string().trim().toLowerCase().email().safeParse(form.get("email"));
  if (!email.success) return { ok: false, message: "Please enter a valid email address." };
  await db.subscriber.upsert({ where: { email: email.data }, update: {}, create: { email: email.data } });
  return { ok: true, message: "Thanks! You're on the list." };
}

/** Topics offered on the contact form (keep in step with ContactForm.tsx); stored in English for the admin inbox. */
const CONTACT_TOPICS = ["Question about an order", "Bulk order", "Product request", "Account or password", "Other"];

/** An email address or a phone number with at least 7 digits. */
function isReachable(v: string) {
  if (z.string().email().safeParse(v).success) return true;
  return /^[+\d\s().\-٠-٩۰-۹]+$/.test(v) && phoneIntl(v).length >= 7 && phoneIntl(v).length <= 15;
}

const contactSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(100),
  email: z.string().trim().min(1, "Please enter your email or phone").max(200).refine(isReachable, "Please enter a valid email or phone number"),
  topic: z.string().trim().transform((v) => (CONTACT_TOPICS.includes(v) ? v : "Other")),
  message: z.string().trim().min(5, "Message is too short").max(4000),
});

const LIMIT = 5; // messages per IP …
const WINDOW = 10 * 60_000; // … in 10 minutes
const TOO_MANY = "Too many messages. Please wait a few minutes or WhatsApp us.";
const FAILED = "Could not send right now — please email or WhatsApp us.";

async function adminUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return host ? `https://${host}/admin/messages` : null;
}

export async function sendContact(_: FormState, form: FormData): Promise<FormState> {
  const values = {
    name: String(form.get("name") ?? "").slice(0, 100),
    email: String(form.get("email") ?? "").slice(0, 200),
    topic: String(form.get("topic") ?? ""),
    message: String(form.get("message") ?? "").slice(0, 4000),
  };
  // hidden honeypot: people never fill it, bots usually do; pretend it worked
  if (String(form.get("website") ?? "")) return { ok: true, message: "Message sent — we'll reply soon." };
  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message, values };
  try {
    const key = `contact:${await clientIp()}`;
    if (await isLimited(key, LIMIT)) return { ok: false, message: TOO_MANY, values };
    await db.contactMessage.create({ data: parsed.data });
    await recordFailure(key, WINDOW);
  } catch (e) {
    console.error("sendContact failed", e);
    return { ok: false, message: FAILED, values };
  }
  await notifyContact({ name: parsed.data.name, contact: parsed.data.email, topic: parsed.data.topic, message: parsed.data.message, adminUrl: await adminUrl() });
  return { ok: true, message: "Message sent — we'll reply soon." };
}

export async function requestProduct(_: FormState, form: FormData): Promise<FormState> {
  const what = String(form.get("what") ?? "").trim().slice(0, 300);
  const email = String(form.get("email") ?? "").trim().slice(0, 200);
  if (what.length < 2) return { ok: false, message: "Tell us what you're looking for." };
  if (email && !isReachable(email)) return { ok: false, message: "Please enter a valid email or phone number" };
  try {
    const key = `contact:${await clientIp()}`;
    if (await isLimited(key, LIMIT)) return { ok: false, message: TOO_MANY };
    // an empty contact is allowed here (the field is optional); the inbox shows "No contact given"
    await db.contactMessage.create({ data: { name: "Product request", email, topic: "Product request", message: what } });
    await recordFailure(key, WINDOW);
  } catch (e) {
    console.error("requestProduct failed", e);
    return { ok: false, message: FAILED };
  }
  await notifyContact({ name: "Product request", contact: email, topic: "Product request", message: what, adminUrl: await adminUrl() });
  return { ok: true, message: "Thanks — we'll look for it." };
}
