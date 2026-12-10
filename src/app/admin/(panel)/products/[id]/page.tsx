import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";
import { ProductForm } from "@/components/admin/ProductForm";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireStaff();
  const { id } = await params;
  const { saved } = await searchParams;
  const [cats, product] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    id === "new" ? null : db.product.findUnique({ where: { id }, include: { variants: { orderBy: { sortOrder: "asc" } } } }),
  ]);
  if (id !== "new" && !product) notFound();

  let gallery: string[] = [];
  if (product) {
    try { gallery = JSON.parse(product.gallery); } catch { gallery = []; }
    if (!gallery.includes(product.image)) gallery = [product.image, ...gallery];
  }

  return (
    <ProductForm
      key={product?.updatedAt.toISOString() ?? "new"}
      categories={cats}
      justSaved={saved === "new" ? "Product created." : saved === "1" ? "Changes saved." : ""}
      product={product && {
        id: product.id, name: product.name, slug: product.slug, description: product.description, brand: product.brand ?? "",
        categoryId: product.categoryId, price: (product.priceCents / 100).toFixed(2),
        oldPrice: product.oldPriceCents ? (product.oldPriceCents / 100).toFixed(2) : "",
        cost: product.costCents ? (product.costCents / 100).toFixed(2) : "",
        sku: product.sku, barcode: product.barcode ?? "", stock: product.stock, lowStockAt: product.lowStockAt, hideWhenOut: product.hideWhenOut,
        status: product.status, showOnHome: product.showOnHome, bestSeller: product.bestSeller, badge: product.badge ?? "",
        tags: product.tags ? product.tags.split(",") : [], size: product.size, sugarFree: product.sugarFree, tint: product.tint,
        gallery, seoTitle: product.seoTitle ?? "", seoDesc: product.seoDesc ?? "",
        variants: product.variants.map((v) => ({ id: v.id, group: v.group as "Pack" | "Size", name: v.name, price: (v.priceCents / 100).toFixed(2), stock: v.stock, sku: v.sku })),
      }}
    />
  );
}
