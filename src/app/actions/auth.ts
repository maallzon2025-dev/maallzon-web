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
import { safeNext } from "@/lib/safe-next";

const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

/** `values` echoes the typed fields back after a server-side error, so the form doesn't lose them. */
export type AuthState = { error?: string; ok?: string; email?: string; values?: Record<string, string> } | null;

// Brute-force guard, stored in the database so it holds across server instances:
// 5 wrong passwords per account, or 20 per IP, lock sign-in for 10 minutes.
const WINDOW = 10 * 60 * 1000;
const TOO_MANY = "Too many attempts. Please wait 10 minutes and try again.";

async function mergeGuestFavorites(userId: string) {
  const ids = await readGuestFavs();
  if (!ids.length) return;
  const existing = await db.product.findMany({ where: { id: { in: ids } }, select: { id: true } });
  for (const p of existing) {
    await db.favorite.upsert({ where: { userId_productId: { userId, productId: p.id } }, update: {}, create: { userId, productId: p.id } });
  }
  await clearGuestFavs();
}

/** Keeps the Subscriber list in step with the user's "send me deals" choice. */
async function setSubscribed(email: string, on: boolean) {
  if (on) await db.subscriber.upsert({ where: { email }, update: {}, create: { email } });
  else await db.subscriber.deleteMany({ where: { email } });
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const staffOnly = form.get("staff") === "1";
  if (!email || !password) return { error: "Enter your email and password.", email };
  const ip = await clientIp();
  if ((await isLimited(`signin:${email}`, 5)) || (await isLimited(`signin-ip:${ip}`, 20))) return { error: TOO_MANY, email };

  const user = await db.user.findUnique({ where: { email } });
  const ok = user ? await bcrypt.compare(password, user.passwordHash) : await bcrypt.compare(password, DUMMY_HASH);
  if (!user || !ok) {
    await recordFailure(`signin:${email}`, WINDOW);
    await recordFailure(`signin-ip:${ip}`, WINDOW);
    return { error: "Wrong email or password.", email };
  }
  if (staffOnly && !STAFF_ROLES.includes(user.role)) return { error: "This account doesn't have access to the admin panel.", email };
  await clearLimit(`signin:${email}`);
  // staff sign-in has no "Keep me signed in" box: always remembered
  await createSession(user.id, staffOnly || form.get("remember") === "on");
  if (user.role === "CUSTOMER") await mergeGuestFavorites(user.id);
  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next"), STAFF_ROLES.includes(user.role) ? "/admin" : "/account"));
}

const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(80, "Name is too long"),
  phone: z.string().trim().max(30, "Phone number is too long").optional(),
  email: z.string().trim().toLowerCase().email("Please enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters").max(200, "Password is too long"),
  confirm: z.string(),
  terms: z.literal("on", { message: "Please accept the terms" }),
  newsletter: z.string().optional(),
});

export async function register(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "");
  // passwords and the terms box are not echoed back
  const values = { name: String(form.get("name") ?? ""), phone: String(form.get("phone") ?? ""), newsletter: form.get("newsletter") ? "on" : "" };
  const fail = (error: string): AuthState => ({ error, email, values });
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const f = parsed.data;
  if (f.password !== f.confirm) return fail("Passwords don't match.");
  const ip = await clientIp();
  if (await isLimited(`register-ip:${ip}`, 10)) return fail(TOO_MANY);
  if (await db.user.findUnique({ where: { email: f.email } })) return fail("An account with this email already exists. Try signing in.");
  // every new account counts: at most 10 sign-ups per IP in 10 minutes
  await recordFailure(`register-ip:${ip}`, WINDOW);
  const user = await db.user.create({
    data: { name: f.name, email: f.email, phone: f.phone || null, passwordHash: await bcrypt.hash(f.password, 10), newsletter: !!f.newsletter },
  });
  if (f.newsletter) await setSubscribed(f.email, true);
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
  name: z.string().trim().min(2, "Please enter your full name").max(80, "Name is too long"),
  phone: z.string().trim().max(30, "Phone number is too long").optional(),
  newsletter: z.string().optional(),
});

export async function updateProfile(_: AuthState, form: FormData): Promise<AuthState> {
  const user = await currentUser();
  if (!user) redirect("/signin");
  const parsed = profileSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const newsletter = !!parsed.data.newsletter;
  await db.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name, phone: parsed.data.phone || null, newsletter },
  });
  await setSubscribed(user.email, newsletter);
  revalidatePath("/", "layout");
  return { ok: "Profile saved." };
}

export async function changePassword(_: AuthState, form: FormData): Promise<AuthState> {
  const user = await currentUser();
  if (!user) redirect("/signin");
  const current = String(form.get("current") ?? "");
  const next = String(form.get("password") ?? "");
  if (next.length < 8) return { error: "New password must be at least 8 characters." };
  if (next.length > 200) return { error: "Password is too long" };
  if (next !== String(form.get("confirm") ?? "")) return { error: "Passwords don't match." };
  const ip = await clientIp();
  if (await isLimited(`pw-change:${user.id}`, 5)) return { error: TOO_MANY };
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await bcrypt.compare(current, row.passwordHash))) {
    await recordFailure(`pw-change:${user.id}`, WINDOW);
    await recordFailure(`signin-ip:${ip}`, WINDOW);
    return { error: "Current password is wrong." };
  }
  await clearLimit(`pw-change:${user.id}`);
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
  if (await isLimited(`email-change:${user.id}`, 5)) return { error: TOO_MANY };
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await bcrypt.compare(current, row.passwordHash))) {
    await recordFailure(`email-change:${user.id}`, WINDOW);
    await recordFailure(`signin-ip:${ip}`, WINDOW);
    return { error: "Current password is wrong." };
  }
  if (email === row.email) return { error: "That is already your email." };
  if (await db.user.findUnique({ where: { email } })) return { error: "Another account already uses this email." };
  await db.user.update({ where: { id: user.id }, data: { email, sessionVersion: { increment: 1 } } });
  // the deals list follows the new address
  if (row.newsletter) {
    await setSubscribed(row.email, false);
    await setSubscribed(email, true);
  }
  await createSession(user.id);
  revalidatePath("/", "layout");
  return { ok: "Email changed. Use the new email next time you sign in." };
}

const addressSchema = z.object({
  id: z.string().optional(),
  // an empty label is saved as "Home" (shown translated)
  label: z.preprocess((v) => (typeof v === "string" && v.trim() && !["Home", "Home address", "المنزل"].includes(v.trim()) ? v : "Home"), z.string().trim().max(40, "Label is too long")),
  city: z.enum(EMIRATES, { message: "Please choose your emirate" }),
  street: z.string().trim().min(1, "Street is required").max(200, "Street is too long"),
  apartment: z.string().trim().max(80, "Apartment / floor is too long").optional(),
  note: z.string().trim().max(300, "Note is too long").optional(),
  isDefault: z.string().optional(),
});

export async function saveAddress(_: AuthState, form: FormData): Promise<AuthState> {
  const user = await currentUser();
  if (!user) redirect("/signin");
  const values = Object.fromEntries(["label", "city", "street", "apartment", "isDefault"].map((k) => [k, String(form.get(k) ?? "")]));
  const parsed = addressSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };
  const { id, isDefault, ...data } = parsed.data;
  if (isDefault) await db.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
  if (id) {
    await db.address.updateMany({ where: { id, userId: user.id }, data: { ...data, isDefault: !!isDefault } });
  } else {
    const count = await db.address.count({ where: { userId: user.id } });
    await db.address.create({ data: { ...data, userId: user.id, isDefault: !!isDefault || count === 0 } });
  }
  await ensureDefaultAddress(user.id);
  revalidatePath("/account");
  return { ok: "Address saved." };
}

/** If the user has addresses but none is the default, the newest one (highest cuid) becomes the default. */
async function ensureDefaultAddress(userId: string) {
  if (await db.address.count({ where: { userId, isDefault: true } })) return;
  const newest = await db.address.findFirst({ where: { userId }, orderBy: { id: "desc" }, select: { id: true } }); // cuid ids grow over time
  if (newest) await db.address.update({ where: { id: newest.id }, data: { isDefault: true } });
}

export async function deleteAddress(id: string) {
  const user = await currentUser();
  if (!user) redirect("/signin");
  await db.address.deleteMany({ where: { id, userId: user.id } });
  await ensureDefaultAddress(user.id);
  revalidatePath("/account");
}

/** Puts a past order back in the cart, with the same pack sizes. Unavailable items are skipped. */
export async function reorder(orderId: string) {
  const user = await currentUser();
  if (!user) redirect("/signin");
  const order = await db.order.findFirst({ where: { id: orderId, userId: user.id }, include: { items: true } });
  if (!order) return;
  const ids = order.items.flatMap((i) => (i.productId ? [i.productId] : []));
  const variants = await db.variant.findMany({ where: { productId: { in: ids } }, select: { id: true, productId: true, name: true, sku: true } });
  let skipped = 0;
  const items: { productId: string; qty: number; variantId?: string }[] = [];
  for (const i of order.items) {
    if (!i.productId) { skipped++; continue; }
    if (!i.variant) { items.push({ productId: i.productId, qty: i.qty }); continue; }
    const own = variants.filter((v) => v.productId === i.productId);
    const v = own.find((x) => x.sku && x.sku === i.sku) ?? own.find((x) => x.name === i.variant);
    // the pack size no longer exists: skip rather than add it at a different price
    if (!v) { skipped++; continue; }
    items.push({ productId: i.productId, qty: i.qty, variantId: v.id });
  }
  const r = items.length ? await addManyToCart(items) : { added: 0, skipped: 0 };
  redirect(skipped + r.skipped > 0 ? "/cart?reorder=partial" : "/cart");
}
