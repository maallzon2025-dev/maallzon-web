import Link from "next/link";
import { Heart } from "lucide-react";
import { db } from "@/lib/db";
import { cardSelect, favoriteIds, visibleProducts, soldOutLast } from "@/lib/store";
import { getMoney, getT } from "@/lib/i18n/server";
import { ProductGrid } from "@/components/store/ProductCard";
import { SectionHead } from "@/components/store/Section";
import { AddAllButton, ShareButton } from "@/components/store/FavoriteControls";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("My favorites") };
}

export default async function FavoritesPage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const { ids: shared } = await searchParams;
  const [favs, t, fmt] = await Promise.all([favoriteIds(), getT(), getMoney()]);
  const sharedIds = shared?.split(",").filter(Boolean).slice(0, 50) ?? null;
  const showIds = sharedIds ?? favs;
  const [saved, picked] = await Promise.all([
    db.product.findMany({ where: { AND: [visibleProducts, { id: { in: showIds } }] }, select: cardSelect }),
    db.product.findMany({ where: { AND: [visibleProducts, { id: { notIn: favs } }, { stock: { gt: 0 } }] }, select: cardSelect, orderBy: [{ isNew: "desc" }, { sold: "desc" }], take: 4 }),
  ]);
  const products = soldOutLast(saved);
  const total = products.reduce((s, p) => s + p.priceCents, 0);

  return (
    <div className="container-mz pb-16 pt-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-orange text-white"><Heart size={24} className="fill-ink text-ink" /></span>
          <div>
            <h1 className="display text-[44px]">{sharedIds ? t("Shared list") : t("My favorites")}</h1>
            <p className="text-[12px] text-muted">{t(products.length === 1 ? "1 product saved · Total {total}" : "{n} products saved · Total {total}", { n: products.length, total: fmt(total) })}</p>
          </div>
        </div>
        {products.length > 0 && (
          <div className="flex gap-2">
            {!sharedIds && <ShareButton ids={favs} />}
            {!sharedIds && <AddAllButton />}
          </div>
        )}
      </div>

      {products.length ? (
        <ProductGrid products={products} favs={favs} />
      ) : (
        <div className="card p-10 text-center">
          <p className="display text-3xl">{t("Nothing saved yet")}</p>
          <p className="mt-2 text-muted">{t("Tap the heart on any product to save it here.")}</p>
          <Link href="/shop" className="btn btn-primary mt-5">{t("Browse products")}</Link>
        </div>
      )}

      <section className="mt-12">
        <SectionHead title={t("Picked for you")} link={{ href: "/shop", label: t("Browse all") }} />
        <ProductGrid products={picked} favs={favs} />
      </section>
    </div>
  );
}
