import Link from "next/link";
import { Bell, Heart } from "lucide-react";
import { db } from "@/lib/db";
import { cardSelect, favoriteIds, visibleProducts } from "@/lib/store";
import { currentUser } from "@/lib/session";
import { money } from "@/lib/format";
import { ProductGrid } from "@/components/store/ProductCard";
import { SectionHead } from "@/components/store/Section";
import { AddAllButton, AlertsToggle, ShareButton } from "@/components/store/FavoriteControls";

export const metadata = { title: "My favorites" };

export default async function FavoritesPage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const { ids: shared } = await searchParams;
  const [favs, user] = await Promise.all([favoriteIds(), currentUser()]);
  const sharedIds = shared?.split(",").filter(Boolean).slice(0, 50) ?? null;
  const showIds = sharedIds ?? favs;
  const [products, picked] = await Promise.all([
    db.product.findMany({ where: { AND: [visibleProducts, { id: { in: showIds } }] }, select: cardSelect }),
    db.product.findMany({ where: { AND: [visibleProducts, { id: { notIn: favs } }] }, select: cardSelect, orderBy: [{ isNew: "desc" }, { sold: "desc" }], take: 4 }),
  ]);
  const total = products.reduce((s, p) => s + p.priceCents, 0);

  return (
    <div className="container-mz pb-16 pt-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-orange text-white"><Heart size={24} className="fill-ink text-ink" /></span>
          <div>
            <h1 className="display text-[44px]">{sharedIds ? "Shared list" : "My favorites"}</h1>
            <p className="text-[12px] text-muted">{products.length} products saved · Total {money(total)}</p>
          </div>
        </div>
        {products.length > 0 && (
          <div className="flex gap-2">
            {!sharedIds && <ShareButton ids={favs} />}
            <AddAllButton />
          </div>
        )}
      </div>

      {products.length ? (
        <ProductGrid products={products} favs={favs} />
      ) : (
        <div className="card p-10 text-center">
          <p className="display text-3xl">Nothing saved yet</p>
          <p className="mt-2 text-muted">Tap the heart on any product to save it here.</p>
          <Link href="/shop" className="btn btn-primary mt-5">Browse products</Link>
        </div>
      )}

      {!sharedIds && (
        <div className="card mt-4 flex items-center gap-4 p-5">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-peach text-orange-deep"><Bell size={18} /></span>
          <span className="flex-1">
            <b className="block text-[14px]">Price-drop alerts</b>
            <span className="text-[12px] text-muted">{user ? "We'll tell you when something on this list goes on sale." : "Sign in to get an email when something on this list goes on sale."}</span>
          </span>
          {user ? <AlertsToggle on={user.priceDropAlerts} /> : <Link href="/signin?next=/favorites" className="btn btn-outline btn-sm">Sign in</Link>}
        </div>
      )}

      <section className="mt-12">
        <SectionHead title="Picked for you" link={{ href: "/shop", label: "Browse all" }} />
        <ProductGrid products={picked} favs={favs} />
      </section>
    </div>
  );
}
