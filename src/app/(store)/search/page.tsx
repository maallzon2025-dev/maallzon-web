import Image from "next/image";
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
import { PhoneBar } from "@/components/store/PhoneChrome";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Search") };
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<CatalogParams> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const [favs, recent, cats, t] = await Promise.all([
    favoriteIds(),
    db.product.findMany({ where: { AND: [visibleProducts, { stock: { gt: 0 } }] }, select: cardSelect, orderBy: { sold: "desc" }, take: 4 }),
    db.category.findMany({ where: { visible: true, showInMenu: true }, orderBy: { sortOrder: "asc" } }),
    getT(),
  ]);
  return (
    <div className="container-mz pb-16">
      {/* phones (design): back arrow + search field as the top bar */}
      <PhoneBar back="/"><div className="min-w-0 flex-1 pe-1"><Suspense><SearchBox compact /></Suspense></div></PhoneBar>
      <div className="mx-auto max-w-[740px] pt-8 max-md:hidden">
        <Suspense><SearchBox big /></Suspense>
      </div>

      {!q && (
        <section className="md:hidden">
          <p className="mb-2 mt-2 text-[11px] font-bold tracking-[0.14em] text-muted uppercase">{t("Browse categories")}</p>
          <div className="grid grid-cols-2 gap-2.5">
            {cats.map((c) => (
              <Link key={c.id} href={`/shop/${c.slug}`} className="flex items-center gap-2.5 rounded-2xl px-3 py-3 text-[13.5px] font-semibold" style={{ background: c.tint }}>
                {c.image && <Image src={c.image} alt="" width={36} height={36} className="h-9 w-9 object-contain" />}
                {t(c.name)}
              </Link>
            ))}
          </div>
        </section>
      )}

      <h1 className={`display mt-4 text-[28px] md:mt-10 md:text-[48px] ${q ? "" : "max-md:hidden"}`}>{q ? t("Results for “{q}”", { q }) : t("All products")}</h1>
      <div className={`mt-3 md:mt-5 ${q ? "" : "max-md:hidden"}`}>
        <Suspense><Catalog base="/search" params={sp} /></Suspense>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ink p-5 text-white">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-orange"><MessageCircle size={18} /></span>
          <span>
            <b className="block text-[14px]">{t("Can't find what you want?")}</b>
            <span className="text-[12px] text-white/70">{t("Tell us — we'll try to stock it.")}</span>
          </span>
        </div>
        <RequestProductForm initial={q || "(no search term)"} />
      </div>

      <section className="mt-12">
        <h2 className="display mb-4 text-[26px] md:mb-5 md:text-[34px]">{t("Popular right now")}</h2>
        <ProductGrid products={recent} favs={favs} />
        <p className="mt-6 text-center"><Link href="/shop" className="btn btn-outline">{t("Browse all products")}</Link></p>
      </section>
    </div>
  );
}
