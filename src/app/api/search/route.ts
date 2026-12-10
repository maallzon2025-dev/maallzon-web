import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { visibleProducts } from "@/lib/store";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 60) ?? "";
  if (q.length < 1) return NextResponse.json({ products: [], categories: [] });
  const [products, categories] = await Promise.all([
    db.product.findMany({
      where: { AND: [visibleProducts, { OR: [{ name: { contains: q, mode: "insensitive" } }, { brand: { contains: q, mode: "insensitive" } }, { tags: { contains: q.toLowerCase(), mode: "insensitive" } }] }] },
      select: { slug: true, name: true, priceCents: true, image: true, tint: true, categoryId: true },
      orderBy: { sold: "desc" },
      take: 5,
    }),
    db.category.findMany({ where: { visible: true }, select: { id: true, slug: true, name: true } }),
  ]);
  const catIds = new Set(products.map((p) => p.categoryId));
  const cats = categories.filter((c) => catIds.has(c.id) || c.name.toLowerCase().includes(q.toLowerCase()));
  return NextResponse.json({
    products: products.map(({ categoryId: _c, ...p }) => p),
    categories: cats.map(({ id: _i, ...c }) => c),
  });
}
