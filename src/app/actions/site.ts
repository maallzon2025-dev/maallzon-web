"use server";

import { z } from "zod";
import { db } from "@/lib/db";

export type FormState = { ok: boolean; message: string } | null;

export async function subscribe(_: FormState, form: FormData): Promise<FormState> {
  const email = z.string().trim().toLowerCase().email().safeParse(form.get("email"));
  if (!email.success) return { ok: false, message: "Please enter a valid email address." };
  await db.subscriber.upsert({ where: { email: email.data }, update: {}, create: { email: email.data } });
  return { ok: true, message: "Thanks! You're on the list." };
}

const contactSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(100),
  email: z.string().trim().min(3, "Please enter your email or phone").max(200),
  topic: z.string().trim().max(60).default("Question"),
  message: z.string().trim().min(5, "Message is too short").max(4000),
});

export async function sendContact(_: FormState, form: FormData): Promise<FormState> {
  const parsed = contactSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  await db.contactMessage.create({ data: parsed.data });
  return { ok: true, message: "Message sent — we'll reply soon." };
}

export async function requestProduct(_: FormState, form: FormData): Promise<FormState> {
  const what = String(form.get("what") ?? "").trim().slice(0, 300);
  const email = String(form.get("email") ?? "").trim().slice(0, 200);
  if (what.length < 2) return { ok: false, message: "Tell us what you're looking for." };
  await db.contactMessage.create({ data: { name: "Product request", email: email || "-", topic: "Product request", message: what } });
  return { ok: true, message: "Thanks — we'll look for it." };
}
