import type { CatalogParams } from "@/lib/catalog";
import { ShopShell } from "@/components/store/ShopShell";

export const metadata = { title: "All products" };

export default async function ShopPage({ searchParams }: { searchParams: Promise<CatalogParams> }) {
  const sp = await searchParams;
  return (
    <ShopShell
      title={sp.deals ? "Deals of the week" : "All products"}
      description="Energy drinks, chips, sweets and everyday snacks — single items or money-saving packs."
      image="/img/cat-energy.png"
      base="/shop"
      sp={sp}
      drinks
    />
  );
}
