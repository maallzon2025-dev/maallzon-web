import { notFound } from "next/navigation";
import type { CatalogParams } from "@/lib/catalog";
import { categoryBySlug } from "@/lib/store";
import { ShopShell } from "@/components/store/ShopShell";
import { getLocale } from "@/lib/i18n/server";

type Props = { params: Promise<{ category: string }>; searchParams: Promise<CatalogParams> };

// title and the 404 check live in ./layout.tsx (same cached lookup, one query per request)

export default async function CategoryPage({ params, searchParams }: Props) {
  const { category } = await params;
  const sp = await searchParams;
  const [cat, { lang }] = await Promise.all([categoryBySlug(category), getLocale()]);
  if (!cat || !cat.visible) notFound();
  return <ShopShell title={cat.name} description={(lang === "ar" && cat.descriptionAr) || cat.description} image={cat.slug === "energy-drinks" ? "/img/cat-energy.png" : cat.image} base={`/shop/${cat.slug}`} sp={sp} fixedCat={cat.slug} />;
}
