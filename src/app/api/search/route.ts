import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { visibleProducts } from "@/lib/store";
import { textWhere } from "@/lib/catalog";
import { AR } from "@/lib/i18n/ar";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 60) ?? "";
  if (q.length < 1) return NextResponse.json({ products: [], categories: [], total: 0 });
  // same matching as the /search page, so "See all N results" agrees with the suggestions
  const where = { AND: [visibleProducts, await textWhere(q)] };
  const [products, total, categories] = await Promise.all([
    db.product.findMany({
      where,
      select: { slug: true, name: true, priceCents: true, image: true, tint: true, categoryId: true },
      orderBy: [{ sold: "desc" }, { id: "asc" }],
      take: 5,
    }),
    db.product.count({ where }),
    db.category.findMany({ where: { visible: true, showInMenu: true }, select: { id: true, slug: true, name: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const catIds = new Set(products.map((p) => p.categoryId));
  const lq = q.toLowerCase();
  const cats = categories.filter((c) => catIds.has(c.id) || c.name.toLowerCase().includes(lq) || (AR[c.name] ?? "").includes(q));
  return NextResponse.json({
    products: products.map(({ categoryId: _c, ...p }) => p),
    categories: cats.map(({ id: _i, ...c }) => c),
    total,
  });
}
