import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import type { CatalogParams } from "@/lib/catalog";
import { ShopShell } from "@/components/store/ShopShell";
import { getT } from "@/lib/i18n/server";

type Props = { params: Promise<{ category: string }>; searchParams: Promise<CatalogParams> };

export async function generateMetadata({ params }: Props) {
  const { category } = await params;
  const [c, t] = await Promise.all([db.category.findUnique({ where: { slug: category } }), getT()]);
  return { title: t(c?.name ?? "Shop") };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { category } = await params;
  const sp = await searchParams;
  const cat = await db.category.findUnique({ where: { slug: category } });
  if (!cat || !cat.visible) notFound();
  return <ShopShell title={cat.name} description={cat.description} image={cat.slug === "energy-drinks" ? "/img/cat-energy.png" : cat.image} base={`/shop/${cat.slug}`} sp={sp} fixedCat={cat.slug} drinks={["energy-drinks", "packs-deals", "drinks-water"].includes(cat.slug)} />;
}
