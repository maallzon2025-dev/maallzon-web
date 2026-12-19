"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";
import { deleteImagesIfUnused, saveImage } from "@/lib/uploads";
import { slugify } from "@/lib/format";
import { OPTION_NAMES, realOptions } from "@/lib/options";

export type SaveState = { error?: string; ok?: string } | null;

const galleryOf = (json: string | null) => {
  try { const g = JSON.parse(json || "[]"); return Array.isArray(g) ? g.filter((x): x is string => typeof x === "string") : []; } catch { return []; }
};

const cents = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").replace(/[^\d.]/g, "");
  if (!s) return null;
  const n = Math.round(parseFloat(s) * 100);
  return Number.isFinite(n) ? n : null;
};
const int = (v: FormDataEntryValue | null, d = 0) => {
  const n = parseInt(String(v ?? ""));
  return Number.isFinite(n) ? Math.max(0, n) : d;
};

/** One bullet per line → JSON array (max 12 lines of 300 chars). */
const lines = (v: FormDataEntryValue | null) =>
  JSON.stringify(String(v ?? "").split(/\r?\n/).map((l) => l.replace(/^[\s•\-*]+/, "").trim()).filter(Boolean).slice(0, 12).map((l) => l.slice(0, 300)));

// every option row (pack, size, colour…) is stored in the group "Pack"; Product.optionName says what it is
const variantSchema = z.array(z.object({
  id: z.string().optional(),
  group: z.literal("Pack"),
  name: z.string().trim().min(1).max(40),
  price: z.string(),
  stock: z.union([z.string(), z.number()]),
  sku: z.string().trim().max(60),
}));

export async function saveProduct(_: SaveState, form: FormData): Promise<SaveState> {
  await requireStaff();
  const id = String(form.get("id") ?? "") || null;
  const name = String(form.get("name") ?? "").trim();
  if (name.length < 2) return { error: "Product name is required." };
  const price = cents(form.get("price"));
  if (price == null || price <= 0) return { error: "Enter a price." };
  const categoryId = String(form.get("categoryId") ?? "");
  if (!(await db.category.findUnique({ where: { id: categoryId } }))) return { error: "Choose a category." };
  const sku = String(form.get("sku") ?? "").trim();
  if (!sku) return { error: "SKU is required." };
  const slug = slugify(String(form.get("slug") ?? "").replace(/^\//, "") || name);
  if (!slug) return { error: "Page URL is not valid." };

  const dupe = await db.product.findFirst({ where: { OR: [{ sku }, { slug }], NOT: id ? { id } : undefined } });
  if (dupe) return { error: dupe.sku === sku ? "Another product already uses this SKU." : "Another product already uses this page URL." };

  // images: kept list (in order, first = main) + new uploads
  let gallery: string[] = [];
  try {
    gallery = (JSON.parse(String(form.get("gallery") ?? "[]")) as unknown[]).filter((x): x is string => typeof x === "string" && (x.startsWith("/") || /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//.test(x))).slice(0, 8);
  } catch { /* ignore */ }
  try {
    for (const f of form.getAll("newImages")) {
      const url = await saveImage(f);
      if (url) gallery.push(url);
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Upload failed." };
  }
  if (!gallery.length) return { error: "Add at least one image." };

  let variants: z.infer<typeof variantSchema> = [];
  try {
    variants = variantSchema.parse(JSON.parse(String(form.get("variants") ?? "[]")));
  } catch {
    return { error: "Check the option rows — each needs a name." };
  }
  for (const v of variants) {
    const vp = cents(v.price);
    if (v.price.trim() && (vp == null || vp <= 0)) return { error: `Enter a valid price for “${v.name}”.` };
  }

  const optionName = OPTION_NAMES.find(([n]) => n === form.get("optionName"))?.[0] ?? "Pack";
  const optionBase = String(form.get("optionBase") ?? "").trim().slice(0, 40);
  const options = realOptions(variants);
  if (options.length && optionName !== "Pack" && !optionBase) return { error: `Write which ${optionName.toLowerCase()} the main product is, so customers can choose it.` };
  const optionNames = [...(optionBase ? [optionBase] : []), ...options.map((v) => v.name)].map((n) => n.toLowerCase());
  if (new Set(optionNames).size !== optionNames.length) return { error: "Two options have the same name." };

  const old = cents(form.get("oldPrice"));
  const badge = String(form.get("badge") ?? "");
  const data = {
    name, slug, categoryId, sku,
    description: String(form.get("description") ?? "").trim().slice(0, 5000),
    descriptionAr: String(form.get("descriptionAr") ?? "").trim().slice(0, 5000),
    details: lines(form.get("details")),
    detailsAr: lines(form.get("detailsAr")),
    brand: String(form.get("brand") ?? "").trim() || null,
    priceCents: price,
    oldPriceCents: old && old > price ? old : null,
    costCents: cents(form.get("cost")),
    barcode: String(form.get("barcode") ?? "").trim() || null,
    stock: int(form.get("stock")),
    lowStockAt: int(form.get("lowStockAt"), 10),
    hideWhenOut: form.get("hideWhenOut") === "on",
    status: ["ACTIVE", "DRAFT", "HIDDEN"].includes(String(form.get("status"))) ? String(form.get("status")) : "DRAFT",
    bestSeller: form.get("bestSeller") === "on",
    isNew: form.get("isNew") === "on",
    badge: badge || null,
    tags: String(form.get("tags") ?? "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 20).join(","),
    size: ["250", "330", "500", "PACK"].includes(String(form.get("size"))) ? String(form.get("size")) : "",
    sugarFree: form.get("sugarFree") === "on",
    optionName, optionBase: options.length ? optionBase : "",
    tint: /^#[0-9a-f]{6}$/i.test(String(form.get("tint"))) ? String(form.get("tint")) : "#FFE9DA",
    image: gallery[0],
    gallery: JSON.stringify(gallery.length > 1 ? gallery : []),
    seoTitle: String(form.get("seoTitle") ?? "").trim() || null,
    seoDesc: String(form.get("seoDesc") ?? "").trim() || null,
  };

  const before = id ? await db.product.findUnique({ where: { id }, select: { image: true, gallery: true } }) : null;
  // the rating is never set from the admin: a new product starts at 0 (no stars) until real reviews exist
  const product = id ? await db.product.update({ where: { id }, data }) : await db.product.create({ data: { ...data, rating: 0 } });
  // photos taken off this product (and used nowhere else) are deleted from storage
  if (before) await deleteImagesIfUnused([before.image, ...galleryOf(before.gallery)]);

  // replace variants
  const keep = variants.filter((v) => v.id).map((v) => v.id!);
  await db.variant.deleteMany({ where: { productId: product.id, id: { notIn: keep } } });
  for (const [i, v] of variants.entries()) {
    const row = { group: v.group, name: v.name, priceCents: cents(v.price) ?? price, stock: int(String(v.stock)), sku: v.sku || `${sku}-${i + 1}`, sortOrder: i };
    if (v.id) await db.variant.updateMany({ where: { id: v.id, productId: product.id }, data: row });
    else await db.variant.create({ data: { ...row, productId: product.id } });
  }

  revalidatePath("/", "layout");
  redirect(`/admin/products/${product.id}?saved=${id ? "1" : "new"}`);
}

export async function deleteProduct(id: string) {
  await requireStaff();
  const used = await db.orderItem.count({ where: { productId: id } });
  if (used) {
    // keep order history intact: hide instead of deleting
    await db.product.update({ where: { id }, data: { status: "HIDDEN" } });
  } else {
    const p = await db.product.delete({ where: { id } });
    await deleteImagesIfUnused([p.image, ...galleryOf(p.gallery)]);
  }
  revalidatePath("/", "layout");
  redirect("/admin/products");
}

export async function moveProducts(ids: string[], categoryId: string) {
  await requireStaff();
  if (!Array.isArray(ids) || !ids.length || typeof categoryId !== "string") return;
  if (!(await db.category.findUnique({ where: { id: categoryId } }))) return;
  await db.product.updateMany({ where: { id: { in: ids } }, data: { categoryId } });
  revalidatePath("/", "layout");
}

export async function bulkProducts(ids: string[], action: "stock" | "draft" | "activate" | "delete", stock?: number) {
  await requireStaff();
  if (!Array.isArray(ids) || !ids.length) return;
  if (action === "stock") {
    // the owner types the real count; nothing is invented
    if (typeof stock !== "number" || !Number.isInteger(stock) || stock < 0 || stock > 1_000_000) return;
    await db.product.updateMany({ where: { id: { in: ids } }, data: { stock } });
  } else if (action === "draft" || action === "activate") {
    await db.product.updateMany({ where: { id: { in: ids } }, data: { status: action === "draft" ? "DRAFT" : "ACTIVE" } });
  } else if (action === "delete") {
    const used = new Set((await db.orderItem.findMany({ where: { productId: { in: ids } }, select: { productId: true } })).map((r) => r.productId));
    await db.product.updateMany({ where: { id: { in: ids.filter((i) => used.has(i)) } }, data: { status: "HIDDEN" } });
    const gone = await db.product.findMany({ where: { id: { in: ids.filter((i) => !used.has(i)) } }, select: { id: true, image: true, gallery: true } });
    await db.product.deleteMany({ where: { id: { in: gone.map((p) => p.id) } } });
    await deleteImagesIfUnused(gone.flatMap((p) => [p.image, ...galleryOf(p.gallery)]));
  }
  revalidatePath("/", "layout");
}

/* ---------- categories ---------- */

export async function saveCategory(_: SaveState, form: FormData): Promise<SaveState> {
  await requireStaff();
  const id = String(form.get("id") ?? "") || null;
  const name = String(form.get("name") ?? "").trim();
  if (name.length < 2) return { error: "Enter a category name." };
  const slug = slugify(name);
  const dupe = await db.category.findFirst({ where: { slug, NOT: id ? { id } : undefined } });
  if (dupe) return { error: "A category with this name already exists." };
  let image: string | null = null;
  try {
    image = await saveImage(form.get("image"));
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Upload failed." };
  }
  const tint = /^#[0-9a-f]{6}$/i.test(String(form.get("tint"))) ? String(form.get("tint")) : "#FFE9DA";
  const data = {
    name, tint,
    description: String(form.get("description") ?? "").trim() || null,
    descriptionAr: String(form.get("descriptionAr") ?? "").trim() || null,
    showInMenu: form.get("showInMenu") === "on",
    ...(image ? { image } : form.get("removeImage") === "1" ? { image: null } : {}),
  };
  if (id) {
    const old = await db.category.findUnique({ where: { id } });
    if (!old) return { error: "This category was deleted." };
    await db.category.update({ where: { id }, data: { ...data, slug } });
    if (old.image && "image" in data && data.image !== old.image) await deleteImagesIfUnused([old.image]);
    // renamed: banners that pointed at the old category page follow it
    if (old.slug !== slug) {
      const from = `/shop/${old.slug}`;
      const banners = await db.banner.findMany({ where: { href: { startsWith: from } } });
      for (const b of banners) {
        if (b.href === from || b.href.startsWith(`${from}?`)) await db.banner.update({ where: { id: b.id }, data: { href: `/shop/${slug}${b.href.slice(from.length)}` } });
      }
    }
    revalidatePath("/", "layout");
    return { ok: "Category saved." };
  }
  const last = await db.category.findFirst({ orderBy: { sortOrder: "desc" } });
  const made = await db.category.create({ data: { ...data, slug, sortOrder: (last?.sortOrder ?? 0) + 1 } });
  revalidatePath("/", "layout");
  redirect(`/admin/categories?created=${made.id}`);
}

export async function toggleCategoryMenu(id: string, on: boolean) {
  await requireStaff();
  await db.category.update({ where: { id }, data: { showInMenu: on } });
  revalidatePath("/", "layout");
}

export async function moveCategory(id: string, dir: -1 | 1) {
  await requireStaff();
  const all = await db.category.findMany({ orderBy: { sortOrder: "asc" } });
  const i = all.findIndex((c) => c.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= all.length) return;
  [all[i], all[j]] = [all[j], all[i]];
  for (const [k, c] of all.entries()) await db.category.update({ where: { id: c.id }, data: { sortOrder: k } });
  revalidatePath("/", "layout");
}

/** Deletes a category. Its products (and discount codes limited to it) go to `moveTo` first. */
export async function deleteCategory(id: string, moveTo?: string) {
  await requireStaff();
  if (typeof id !== "string") return { error: "Category not found." };
  const me = await db.category.findUnique({ where: { id } });
  if (!me) return { ok: true };
  const n = await db.product.count({ where: { categoryId: id } });
  const target = typeof moveTo === "string" && moveTo !== id ? await db.category.findUnique({ where: { id: moveTo } }) : null;
  if (n) {
    if (!target) return { error: `Choose where its ${n} products should go.` };
    await db.product.updateMany({ where: { categoryId: id }, data: { categoryId: target.id } });
  }
  // a code only for this category must not turn into a code for the whole store
  if (target) await db.promoCode.updateMany({ where: { categoryId: id }, data: { categoryId: target.id } });
  else await db.promoCode.updateMany({ where: { categoryId: id }, data: { categoryId: null, endsAt: new Date() } });
  // banners that opened this category now open the new one (or the whole shop)
  const from = `/shop/${me.slug}`;
  for (const b of await db.banner.findMany({ where: { href: { startsWith: from } } })) {
    if (b.href === from || b.href.startsWith(`${from}?`)) await db.banner.update({ where: { id: b.id }, data: { href: target ? `/shop/${target.slug}` : "/shop" } });
  }
  await db.category.delete({ where: { id } });
  await deleteImagesIfUnused([me.image]);
  revalidatePath("/", "layout");
  return { ok: true };
}
