"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { EMIRATES } from "@/lib/format";
import { clearGuestFavs, readGuestFavs } from "@/lib/cart";
import { addManyToCart } from "./cart";
import { clearLimit, clientIp, isLimited, recordFailure } from "@/lib/ratelimit";
import { createSession, currentUser, destroySession, STAFF_ROLES } from "@/lib/session";

const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

export type AuthState = { error?: string; ok?: string; email?: string } | null;

// Brute-force guard, stored in the database so it holds across server instances:
// 5 wrong passwords per account, or 20 per IP, lock sign-in for 10 minutes.
const WINDOW = 10 * 60 * 1000;

async function mergeGuestFavorites(userId: string) {
  const ids = await readGuestFavs();
  if (!ids.length) return;
  const existing = await db.product.findMany({ where: { id: { in: ids } }, select: { id: true } });
  for (const p of existing) {
    await db.favorite.upsert({ where: { userId_productId: { userId, productId: p.id } }, update: {}, create: { userId, productId: p.id } });
  }
  await clearGuestFavs();
}

function safeNext(next: unknown, fallback: string) {
  const s = typeof next === "string" ? next : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : fallback;
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const staffOnly = form.get("staff") === "1";
  if (!email || !password) return { error: "Enter your email and password.", email };
  const ip = await clientIp();
  if ((await isLimited(`signin:${email}`, 5)) || (await isLimited(`signin-ip:${ip}`, 20))) return { error: "Too many attempts. Please wait 10 minutes and try again.", email };

  const user = await db.user.findUnique({ where: { email } });
  const ok = user ? await bcrypt.compare(password, user.passwordHash) : await bcrypt.compare(password, DUMMY_HASH);
  if (!user || !ok) {
    await recordFailure(`signin:${email}`, WINDOW);
    await recordFailure(`signin-ip:${ip}`, WINDOW);
    return { error: "Wrong email or password.", email };
  }
  if (staffOnly && !STAFF_ROLES.includes(user.role)) return { error: "This account doesn't have access to the admin panel.", email };
  await clearLimit(`signin:${email}`);
  await createSession(user.id);
  if (user.role === "CUSTOMER") await mergeGuestFavorites(user.id);
  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next"), STAFF_ROLES.includes(user.role) ? "/admin" : "/account"));
}

const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(80),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().toLowerCase().email("Please enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
  confirm: z.string(),
  terms: z.literal("on", { message: "Please accept the terms" }),
  newsletter: z.string().optional(),
});

export async function register(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  const email = String(form.get("email") ?? "");
  if (!parsed.success) return { error: parsed.error.issues[0].message, email };
  const f = parsed.data;
  if (f.password !== f.confirm) return { error: "Passwords don't match.", email };
  if (await db.user.findUnique({ where: { email: f.email } })) return { error: "An account with this email already exists. Try signing in.", email };
  const user = await db.user.create({
    data: { name: f.name, email: f.email, phone: f.phone || null, passwordHash: await bcrypt.hash(f.password, 10), newsletter: !!f.newsletter },
  });
  if (f.newsletter) await db.subscriber.upsert({ where: { email: f.email }, update: {}, create: { email: f.email } });
  await createSession(user.id);
  await mergeGuestFavorites(user.id);
  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next"), "/account"));
}

export async function signOut() {
  const user = await currentUser();
  await destroySession();
  revalidatePath("/", "layout");
  redirect(user && STAFF_ROLES.includes(user.role) ? "/admin/login" : "/");
}

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(30).optional(),
  priceDropAlerts: z.string().optional(),
});

export async function updateProfile(_: AuthState, form: FormData): Promise<AuthState> {
  const user = await currentUser();
  if (!user) redirect("/signin");
  const parsed = profileSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Please check your details." };
  await db.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name, phone: parsed.data.phone || null, priceDropAlerts: !!parsed.data.priceDropAlerts },
  });
  revalidatePath("/", "layout");
  return { ok: "Profile saved." };
}

export async function changePassword(_: AuthState, form: FormData): Promise<AuthState> {
  const user = await currentUser();
  if (!user) redirect("/signin");
  const current = String(form.get("current") ?? "");
  const next = String(form.get("password") ?? "");
  if (next.length < 8) return { error: "New password must be at least 8 characters." };
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await bcrypt.compare(current, row.passwordHash))) return { error: "Current password is wrong." };
  // signs out every other device; this one gets a fresh session
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(next, 10), sessionVersion: { increment: 1 } } });
  await createSession(user.id);
  return { ok: "Password changed. Other devices have been signed out." };
}

/** Changes the email used to sign in. Needs the current password; other devices are signed out. */
export async function changeEmail(_: AuthState, form: FormData): Promise<AuthState> {
  const user = await currentUser();
  if (!user) redirect("/signin");
  const parsed = z.string().trim().toLowerCase().email().max(200).safeParse(form.get("email"));
  if (!parsed.success) return { error: "Please enter a valid email" };
  const email = parsed.data;
  const current = String(form.get("current") ?? "");
  const ip = await clientIp();
  if (await isLimited(`email-change:${user.id}`, 5)) return { error: "Too many attempts. Please wait 10 minutes and try again." };
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await bcrypt.compare(current, row.passwordHash))) {
    await recordFailure(`email-change:${user.id}`, WINDOW);
    await recordFailure(`signin-ip:${ip}`, WINDOW);
    return { error: "Current password is wrong." };
  }
  if (email === row.email) return { error: "That is already your email." };
  if (await db.user.findUnique({ where: { email } })) return { error: "Another account already uses this email." };
  await db.user.update({ where: { id: user.id }, data: { email, sessionVersion: { increment: 1 } } });
  await createSession(user.id);
  revalidatePath("/", "layout");
  return { ok: "Email changed. Use the new email next time you sign in." };
}

const addressSchema = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1).max(40).default("Home"),
  city: z.enum(EMIRATES, { message: "Please choose your emirate" }),
  street: z.string().trim().min(1, "Street is required").max(200),
  apartment: z.string().trim().max(80).optional(),
  note: z.string().trim().max(300).optional(),
  isDefault: z.string().optional(),
});

export async function saveAddress(_: AuthState, form: FormData): Promise<AuthState> {
  const user = await currentUser();
  if (!user) redirect("/signin");
  const parsed = addressSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, isDefault, ...data } = parsed.data;
  if (isDefault) await db.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
  if (id) {
    await db.address.updateMany({ where: { id, userId: user.id }, data: { ...data, isDefault: !!isDefault } });
  } else {
    const count = await db.address.count({ where: { userId: user.id } });
    await db.address.create({ data: { ...data, userId: user.id, isDefault: !!isDefault || count === 0 } });
  }
  revalidatePath("/account");
  return { ok: "Address saved." };
}

export async function deleteAddress(id: string) {
  const user = await currentUser();
  if (!user) redirect("/signin");
  await db.address.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/account");
}

export async function reorder(orderId: string) {
  const user = await currentUser();
  if (!user) redirect("/signin");
  const order = await db.order.findFirst({ where: { id: orderId, userId: user.id }, include: { items: true } });
  if (!order) return;
  await addManyToCart(order.items.filter((i) => i.productId).map((i) => ({ productId: i.productId!, qty: i.qty })));
  redirect("/cart");
}
