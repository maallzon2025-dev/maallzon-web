"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";
import { saveImage } from "@/lib/uploads";
import { slugify } from "@/lib/format";

export type SaveState = { error?: string; ok?: string } | null;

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

const variantSchema = z.array(z.object({
  id: z.string().optional(),
  group: z.enum(["Pack", "Size"]),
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
    return { error: "Check the variant rows — each needs a name." };
  }

  const old = cents(form.get("oldPrice"));
  const badge = String(form.get("badge") ?? "");
  const data = {
    name, slug, categoryId, sku,
    description: String(form.get("description") ?? "").trim().slice(0, 5000),
    brand: String(form.get("brand") ?? "").trim() || null,
    priceCents: price,
    oldPriceCents: old && old > price ? old : null,
    costCents: cents(form.get("cost")),
    barcode: String(form.get("barcode") ?? "").trim() || null,
    stock: int(form.get("stock")),
    lowStockAt: int(form.get("lowStockAt"), 10),
    hideWhenOut: form.get("hideWhenOut") === "on",
    status: ["ACTIVE", "DRAFT", "HIDDEN"].includes(String(form.get("status"))) ? String(form.get("status")) : "DRAFT",
    showOnHome: form.get("showOnHome") === "on",
    bestSeller: form.get("bestSeller") === "on",
    isNew: badge === "New",
    badge: badge || null,
    tags: String(form.get("tags") ?? "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 20).join(","),
    size: ["250", "330", "500", "PACK"].includes(String(form.get("size"))) ? String(form.get("size")) : "",
    sugarFree: form.get("sugarFree") === "on",
    tint: /^#[0-9a-f]{6}$/i.test(String(form.get("tint"))) ? String(form.get("tint")) : "#FFE9DA",
    image: gallery[0],
    gallery: JSON.stringify(gallery.length > 1 ? gallery : []),
    seoTitle: String(form.get("seoTitle") ?? "").trim() || null,
    seoDesc: String(form.get("seoDesc") ?? "").trim() || null,
  };

  const product = id ? await db.product.update({ where: { id }, data }) : await db.product.create({ data: { ...data, rating: 0 } });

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
    await db.product.delete({ where: { id } });
  }
  revalidatePath("/", "layout");
  redirect("/admin/products");
}

export async function bulkProducts(ids: string[], action: "restock" | "draft" | "activate" | "delete") {
  await requireStaff();
  if (!ids.length) return;
  if (action === "restock") {
    const rows = await db.product.findMany({ where: { id: { in: ids } } });
    for (const p of rows) await db.product.update({ where: { id: p.id }, data: { stock: Math.max(p.stock, p.lowStockAt * 5, 50) } });
  } else if (action === "draft" || action === "activate") {
    await db.product.updateMany({ where: { id: { in: ids } }, data: { status: action === "draft" ? "DRAFT" : "ACTIVE" } });
  } else if (action === "delete") {
    const used = new Set((await db.orderItem.findMany({ where: { productId: { in: ids } }, select: { productId: true } })).map((r) => r.productId));
    await db.product.updateMany({ where: { id: { in: ids.filter((i) => used.has(i)) } }, data: { status: "HIDDEN" } });
    await db.product.deleteMany({ where: { id: { in: ids.filter((i) => !used.has(i)) } } });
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
    showInMenu: form.get("showInMenu") === "on",
    ...(image ? { image } : {}),
  };
  if (id) await db.category.update({ where: { id }, data: { ...data, slug } });
  else {
    const last = await db.category.findFirst({ orderBy: { sortOrder: "desc" } });
    await db.category.create({ data: { ...data, slug, sortOrder: (last?.sortOrder ?? 0) + 1 } });
  }
  revalidatePath("/", "layout");
  return { ok: id ? "Category saved." : "Category created." };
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

export async function deleteCategory(id: string) {
  await requireStaff();
  const n = await db.product.count({ where: { categoryId: id } });
  if (n) return { error: `Move its ${n} products to another category first.` };
  await db.category.delete({ where: { id } });
  revalidatePath("/", "layout");
  return { ok: true };
}
