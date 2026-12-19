"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";
import { deleteImagesIfUnused, findUnusedImages, saveImage } from "@/lib/uploads";

export type AdminState = { error?: string; ok?: string } | null;

const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const cents = (v: string) => {
  const s = v.replace(/[^\d.]/g, "");
  return s ? Math.round(parseFloat(s) * 100) : null;
};
// a picked day starts at midnight in the UAE, not in UTC
const date = (v: string) => {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00+04:00`) : null;
  return d && !isNaN(d.getTime()) ? d : null;
};

/* ---------- promo codes ---------- */

export async function createPromo(_: AdminState, f: FormData): Promise<AdminState> {
  await requireStaff();
  const code = str(f, "code", 30).toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  if (code.length < 3) return { error: "Code needs at least 3 letters or numbers." };
  if (await db.promoCode.findUnique({ where: { code } })) return { error: "This code already exists." };
  const type = ["PERCENT", "FIXED", "FREESHIP"].includes(str(f, "type")) ? str(f, "type") : "PERCENT";
  const raw = str(f, "value");
  let value = 0;
  if (type === "PERCENT") {
    value = parseInt(raw.replace(/\D/g, "")) || 0;
    if (value < 1 || value > 100) return { error: "Percentage must be between 1 and 100." };
  } else if (type === "FIXED") {
    value = cents(raw) ?? 0;
    if (value <= 0) return { error: "Enter the discount amount." };
  }
  const startsAt = date(str(f, "startsAt"));
  const endsAt = date(str(f, "endsAt"));
  if (startsAt && endsAt && endsAt < startsAt) return { error: "End date is before the start date." };
  const limit = parseInt(str(f, "usageLimit"));
  const description =
    str(f, "description") ||
    (type === "PERCENT" ? `${value}% off everything` : type === "FIXED" ? `AED ${(value / 100).toFixed(2)} off` : "Free delivery");
  await db.promoCode.create({
    data: {
      code, type, value, description,
      minOrderCents: cents(str(f, "minOrder")) ?? 0,
      usageLimit: Number.isFinite(limit) && limit > 0 ? limit : null,
      startsAt, endsAt: endsAt ? new Date(endsAt.getTime() + 86399999) : null,
      onePerCustomer: f.get("onePerCustomer") === "on",
      firstOrderOnly: f.get("firstOrderOnly") === "on",
    },
  });
  revalidatePath("/admin/promotions");
  return { ok: `Code ${code} created.` };
}

export async function deletePromo(id: string) {
  await requireStaff();
  await db.promoCode.delete({ where: { id } });
  revalidatePath("/admin/promotions");
}

/* ---------- banners ---------- */

export async function toggleBanner(id: string, live: boolean) {
  await requireStaff();
  await db.banner.update({ where: { id }, data: { live } });
  revalidatePath("/", "layout");
}

export async function saveBanner(_: AdminState, f: FormData): Promise<AdminState> {
  await requireStaff();
  const id = str(f, "id") || null;
  const title = String(f.get("title") ?? "").trim().slice(0, 80);
  if (!title) return { error: "Enter a headline." };
  let href = str(f, "href") || "/shop";
  // a full link to this store (copied from the browser) becomes a path
  if (/^https?:\/\//i.test(href)) {
    try {
      const u = new URL(href);
      const host = (await headers()).get("host");
      if (u.host === host) href = u.pathname + u.search;
    } catch { /* not a link */ }
  }
  if (!href.startsWith("/") || href.startsWith("//")) return { error: "Link must be a page on this site, e.g. /shop/energy-drinks" };
  let image: string | null = null;
  try { image = await saveImage(f.get("image")); } catch (e) { return { error: e instanceof Error ? e.message : "Upload failed." }; }
  if (!id && !image) return { error: "Upload a banner image." };
  const data = {
    title, href,
    eyebrow: str(f, "eyebrow", 40),
    subtitle: str(f, "subtitle"),
    linkLabel: str(f, "linkLabel", 30) || "Shop now",
    titleAr: String(f.get("titleAr") ?? "").trim().slice(0, 80),
    eyebrowAr: str(f, "eyebrowAr", 40),
    subtitleAr: str(f, "subtitleAr"),
    linkLabelAr: str(f, "linkLabelAr", 30),
    slot: str(f, "slot") === "HERO" ? "HERO" : "SIDE",
    theme: ["orange", "dark", "peach"].includes(str(f, "theme")) ? str(f, "theme") : "orange",
    startsAt: date(str(f, "startsAt")),
    ...(image ? { image } : {}),
  };
  if (id) {
    const old = await db.banner.findUnique({ where: { id }, select: { image: true } });
    await db.banner.update({ where: { id }, data });
    if (image && old && old.image !== image) await deleteImagesIfUnused([old.image]);
    revalidatePath("/", "layout");
    return { ok: "Banner saved." };
  }
  // new banners go to the end of the list
  const last = await db.banner.findFirst({ orderBy: { sortOrder: "desc" } });
  await db.banner.create({ data: { ...data, image: image!, live: true, sortOrder: (last?.sortOrder ?? 0) + 1 } });
  revalidatePath("/", "layout");
  redirect("/admin/promotions?saved=banner");
}

/** Moves a banner one place up or down among the banners of the same position (main / side). */
export async function moveBanner(id: string, dir: -1 | 1) {
  await requireStaff();
  if (typeof id !== "string" || (dir !== -1 && dir !== 1)) return;
  const me = await db.banner.findUnique({ where: { id } });
  if (!me) return;
  const all = await db.banner.findMany({ where: { slot: me.slot }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
  const i = all.findIndex((b) => b.id === id);
  const j = i + dir;
  if (j < 0 || j >= all.length) return;
  const orders = all.map((b) => b.sortOrder).sort((a, b) => a - b);
  // keep the slot's own sort values (so the two positions stay interleaved as before), but make them distinct
  for (let k = 1; k < orders.length; k++) if (orders[k] <= orders[k - 1]) orders[k] = orders[k - 1] + 1;
  [all[i], all[j]] = [all[j], all[i]];
  for (const [k, b] of all.entries()) await db.banner.update({ where: { id: b.id }, data: { sortOrder: orders[k] } });
  revalidatePath("/", "layout");
}

export async function deleteBanner(id: string) {
  await requireStaff();
  const b = await db.banner.delete({ where: { id } });
  await deleteImagesIfUnused([b.image]);
  revalidatePath("/", "layout");
}

/* ---------- unused photos (owner only) ---------- */

/** Lists uploaded photos that no product, category, banner or past order uses. */
export async function scanUnusedImages() {
  await requireStaff(["OWNER"]);
  try {
    return { images: await findUnusedImages() };
  } catch (e) {
    console.error("Could not list photos", e);
    return { error: "Could not read the photo storage. Try again in a minute." };
  }
}

/** Deletes the listed photos; each is checked again first, so one that is in use now stays. */
export async function deleteUnusedImages(urls: string[]) {
  await requireStaff(["OWNER"]);
  if (!Array.isArray(urls) || !urls.every((u) => typeof u === "string")) return { error: "Nothing to delete." };
  const n = await deleteImagesIfUnused(urls.slice(0, 2000));
  return { deleted: n };
}

/* ---------- messages ---------- */

export async function setMessageHandled(id: string, handled: boolean) {
  await requireStaff();
  await db.contactMessage.updateMany({ where: { id }, data: { handled: !!handled } });
  revalidatePath("/admin", "layout");
}

export async function deleteMessage(id: string) {
  await requireStaff();
  await db.contactMessage.deleteMany({ where: { id } });
  revalidatePath("/admin", "layout");
}

/* ---------- settings (owner only) ---------- */

export async function saveSettings(_: AdminState, f: FormData): Promise<AdminState> {
  await requireStaff(["OWNER"]);
  const email = str(f, "email");
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Contact email is not valid." };
  const currency = str(f, "currency");
  const symbols: Record<string, string> = { AED: "AED ", USD: "$", EUR: "€", TJS: "SM ", RUB: "₽" };
  const free = cents(str(f, "freeDeliveryOver"));
  const usdRate = Number(str(f, "usdRate"));
  await db.storeSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
  await db.storeSettings.update({
    where: { id: 1 },
    data: {
      storeName: str(f, "storeName") || "Maallzon",
      email, phone: str(f, "phone"), instagram: str(f, "instagram"),
      address: str(f, "address"), city: str(f, "city"), openingHours: str(f, "openingHours"),
      legalName: str(f, "legalName"), tradeLicence: str(f, "tradeLicence", 60), vatTrn: str(f, "vatTrn", 30),
      ...(symbols[currency] ? { currency, currencySymbol: symbols[currency] } : {}),
      ...(usdRate > 0 && usdRate < 1000 ? { usdRate } : {}),
      isOpen: f.get("isOpen") === "on",
      freeDeliveryOver: free ?? 0,
      codEnabled: f.get("codEnabled") === "on",
      cardOnDelivery: f.get("cardOnDelivery") === "on",
    },
  });
  // delivery zones
  const ids = f.getAll("zoneId").map(String);
  for (const zid of ids) {
    const name = str(f, `zoneName_${zid}`);
    if (!name) continue;
    const data = {
      name,
      feeCents: cents(str(f, `zoneFee_${zid}`)) ?? 0,
      time: str(f, `zoneTime_${zid}`, 40),
      enabled: f.get(`zoneOn_${zid}`) === "on",
      isPickup: f.get(`zonePickup_${zid}`) === "on",
    };
    if (zid.startsWith("new")) await db.deliveryZone.create({ data: { ...data, sortOrder: 99 } });
    else await db.deliveryZone.update({ where: { id: zid }, data });
  }
  revalidatePath("/", "layout");
  return { ok: "Settings saved." };
}

export async function deleteZone(id: string) {
  await requireStaff(["OWNER"]);
  await db.deliveryZone.delete({ where: { id } });
  revalidatePath("/", "layout");
}

/* ---------- staff ---------- */

export async function inviteStaff(_: AdminState, f: FormData): Promise<AdminState & { password?: string }> {
  await requireStaff(["OWNER"]);
  const name = str(f, "name", 80);
  const email = str(f, "email").toLowerCase();
  const role = ["MANAGER", "COURIER"].includes(str(f, "role")) ? str(f, "role") : "COURIER";
  if (!name) return { error: "Enter a name." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Enter a valid email." };
  const existing = await db.user.findUnique({ where: { email } });
  if (existing && existing.role !== "CUSTOMER") return { error: "This person is already staff." };
  // a one-time password the owner hands over; they can change it after signing in
  const password = crypto.randomBytes(9).toString("base64url");
  const passwordHash = await bcrypt.hash(password, 10);
  if (existing) await db.user.update({ where: { id: existing.id }, data: { role, name, passwordHash, sessionVersion: { increment: 1 } } });
  else await db.user.create({ data: { name, email, role, passwordHash } });
  revalidatePath("/admin/settings");
  return { ok: `${name} added as ${role.toLowerCase()}.`, password };
}

export async function removeStaff(id: string) {
  const me = await requireStaff(["OWNER"]);
  if (id === me.id) return;
  const u = await db.user.findUnique({ where: { id } });
  if (!u || u.role === "OWNER") return;
  await db.user.update({ where: { id }, data: { role: "CUSTOMER", sessionVersion: { increment: 1 } } });
  revalidatePath("/admin/settings");
}
