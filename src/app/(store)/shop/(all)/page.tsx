import type { CatalogParams } from "@/lib/catalog";
import { ShopShell } from "@/components/store/ShopShell";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("All products") };
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<CatalogParams> }) {
  const sp = await searchParams;
  const t = await getT();
  return (
    <ShopShell
      title={sp.deals ? "Deals of the week" : "All products"}
      description={t("Energy drinks, chips, sweets and everyday snacks — single items or money-saving packs.")}
      image="/img/cat-energy.png"
      base="/shop"
      sp={sp}
      drinks
    />
  );
}
