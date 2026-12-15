import { notFound } from "next/navigation";
import type { CatalogParams } from "@/lib/catalog";
import { categoryBySlug } from "@/lib/store";
import { ShopShell } from "@/components/store/ShopShell";

type Props = { params: Promise<{ category: string }>; searchParams: Promise<CatalogParams> };

// title and the 404 check live in ./layout.tsx (same cached lookup, one query per request)

export default async function CategoryPage({ params, searchParams }: Props) {
  const { category } = await params;
  const sp = await searchParams;
  const cat = await categoryBySlug(category);
  if (!cat || !cat.visible) notFound();
  return <ShopShell title={cat.name} description={cat.description} image={cat.slug === "energy-drinks" ? "/img/cat-energy.png" : cat.image} base={`/shop/${cat.slug}`} sp={sp} fixedCat={cat.slug} drinks={["energy-drinks", "packs-deals", "drinks-water"].includes(cat.slug)} />;
}
