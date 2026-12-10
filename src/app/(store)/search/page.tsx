import Link from "next/link";
import { Suspense } from "react";
import { MessageCircle } from "lucide-react";
import { db } from "@/lib/db";
import { cardSelect, favoriteIds, visibleProducts } from "@/lib/store";
import type { CatalogParams } from "@/lib/catalog";
import { Catalog } from "@/components/store/Catalog";
import { SearchBox } from "@/components/store/SearchBox";
import { ProductGrid } from "@/components/store/ProductCard";
import { RequestProductForm } from "@/components/store/Forms";

export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<CatalogParams> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const [favs, recent] = await Promise.all([
    favoriteIds(),
    db.product.findMany({ where: visibleProducts, select: cardSelect, orderBy: { rating: "desc" }, take: 4 }),
  ]);
  return (
    <div className="container-mz pb-16">
      <div className="mx-auto max-w-[740px] pt-8">
        <Suspense><SearchBox big /></Suspense>
      </div>
      <h1 className="display mt-10 text-[40px] sm:text-[48px]">{q ? <>Results for “{q}”</> : "All products"}</h1>
      <div className="mt-5">
        <Suspense><Catalog base="/search" params={sp} /></Suspense>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ink p-5 text-white">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-orange"><MessageCircle size={18} /></span>
          <span>
            <b className="block text-[14px]">Can&apos;t find what you want?</b>
            <span className="text-[12px] text-white/70">Tell us — we&apos;ll try to stock it.</span>
          </span>
        </div>
        <RequestProductForm initial={q || "(no search term)"} />
      </div>

      <section className="mt-12">
        <h2 className="display mb-5 text-[34px]">Popular right now</h2>
        <ProductGrid products={recent} favs={favs} />
        <p className="mt-6 text-center"><Link href="/shop" className="btn btn-outline">Browse all products</Link></p>
      </section>
    </div>
  );
}
