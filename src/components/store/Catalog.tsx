import Link from "next/link";
import { FilterPanel } from "./FilterPanel";
import Image from "next/image";
import { ChevronLeft, ChevronRight, LayoutGrid, List, SlidersHorizontal, Star } from "lucide-react";
import { db } from "@/lib/db";
import { listingFacets, PAGE_SIZE, SIZE_BUCKETS, SORTS, searchCatalog, withParams, type CatalogParams } from "@/lib/catalog";
import { cardPrice, favoriteIds } from "@/lib/store";
import { getLocale, getMoney, getT } from "@/lib/i18n/server";
import { ProductGrid, Badge } from "./ProductCard";
import { LinkPending } from "./LinkPending";
import { AddButton } from "./CardButtons";
import { SortSelect } from "./SortSelect";
import { FilterButton } from "./PhoneChrome";

const arr = (v?: string | string[]) => (v == null ? [] : Array.isArray(v) ? v : [v]);

export async function Catalog({ base, params, fixedCat }: { base: string; params: CatalogParams; fixedCat?: string }) {
  const p = { ...params, cat: fixedCat ?? params.cat };
  const locale = await getLocale();
  const usd = locale.cur === "USD";
  const [{ total, products, page, pages }, favs, cats, t, fmt, facets] = await Promise.all([
    searchCatalog(p, usd ? locale.rate : undefined),
    favoriteIds(),
    db.category.findMany({ where: { visible: true }, orderBy: { sortOrder: "asc" } }),
    getT(),
    getMoney(),
    listingFacets(p.cat),
  ]);
  const sizes = arr(params.size);
  const sugar = arr(params.sugar);
  const view = params.view === "list" ? "list" : "grid";
  const activeCount = [params.min, params.max, params.instock, params.deals].filter(Boolean).length + sizes.length + sugar.length;
  const sizeOptions = SIZE_BUCKETS.filter(([v]) => facets.sizes.includes(v) || sizes.includes(v));
  const sort = SORTS.some(([v]) => v === params.sort) ? params.sort! : "popular";
  const search = base === "/search";
  const from = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const countLabel = total === 1 ? t("1 product") : t("{n} products", { n: total });
  const [showA, showB] = t(total === 1 ? "Showing {range} of 1 product" : "Showing {range} of {total} products", { total }).split("{range}");

  return (
    <div className="grid gap-6 lg:grid-cols-[230px_1fr]">
      {/* phones & tablets (design): Filters button + sort side by side */}
      <div className="-mb-3 flex items-center gap-2 lg:hidden">
        <FilterButton count={activeCount} />
        <div className="flex-1 [&_label]:block [&_label]:text-[0px] [&_select]:!h-11 [&_select]:!w-full [&_select]:!rounded-xl"><SortSelect value={sort} options={SORTS.map(([v, l]) => ({ v, l }))} /></div>
      </div>
      {/* FILTERS */}
      <FilterPanel active={activeCount}>
        <summary className="flex cursor-pointer list-none items-center justify-between p-4 group-open:pb-0 sm:p-5 sm:group-open:pb-0 lg:cursor-default [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2 text-[15px] font-bold"><SlidersHorizontal size={16} /> {t("Filters")}{activeCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-orange px-1 text-[10px] text-white">{activeCount}</span>}</span>
          <span className="flex items-center gap-4">
            <Link href={search ? withParams(base, {}, { q: params.q }) : base} className="text-[12px] font-semibold text-orange-deep">{t("Clear all")}</Link>
            <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-[#F1ECE7] text-[18px] leading-none lg:hidden">×</span>
          </span>
        </summary>
        <form action={base} className="p-5 pt-4 text-[13px]">
          {params.q && <input type="hidden" name="q" value={params.q} />}
          {params.sort && <input type="hidden" name="sort" value={params.sort} />}
          {params.view && <input type="hidden" name="view" value={params.view} />}
          {search && params.cat && <input type="hidden" name="cat" value={params.cat} />}
          {params.deals && <input type="hidden" name="deals" value="1" />}
          <fieldset>
            <legend className="mb-2 text-[11px] font-bold tracking-[0.1em] text-muted uppercase">{t("Category")}</legend>
            <div className="space-y-2">
              {cats.filter((c) => c.showInMenu).map((c) => (
                <Link key={c.id} href={search ? withParams(base, params, { cat: p.cat === c.slug ? undefined : c.slug, page: undefined }) : withParams(`/shop/${c.slug}`, params, { size: undefined, sugar: undefined, page: undefined })} className="flex items-center gap-2.5">
                  <span className={`grid h-4 w-4 place-items-center rounded-full border-2 ${p.cat === c.slug ? "border-orange-deep" : "border-line-2"}`}>
                    {p.cat === c.slug && <span className="h-2 w-2 rounded-full bg-orange-deep" />}
                  </span>
                  {t(c.name)}
                </Link>
              ))}
            </div>
          </fieldset>
          <hr className="my-4 border-line" />
          <fieldset>
            <legend className="mb-2 text-[11px] font-bold tracking-[0.1em] text-muted uppercase">{t("Price")}</legend>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] text-muted">{t("Min")}
                <input name="min" inputMode="decimal" defaultValue={params.min} placeholder={usd ? "$0" : t("AED {n}", { n: 0 })} className="field mt-1 !py-2" />
              </label>
              <label className="text-[11px] text-muted">{t("Max")}
                <input name="max" inputMode="decimal" defaultValue={params.max} placeholder={usd ? "$15" : t("AED {n}", { n: 50 })} className="field mt-1 !py-2" />
              </label>
            </div>
          </fieldset>
          {sizeOptions.length > 0 && <><hr className="my-4 border-line" />
          <fieldset>
            <legend className="mb-2 text-[11px] font-bold tracking-[0.1em] text-muted uppercase">{t("Can size")}</legend>
            <div className="space-y-2">
              {sizeOptions.map(([v, l]) => (
                <label key={v} className="flex items-center gap-2.5">
                  <input type="checkbox" name="size" value={v} defaultChecked={sizes.includes(v)} className="h-4 w-4" /> {t(l)}
                </label>
              ))}
            </div>
          </fieldset></>}
          {(facets.sugar || sugar.length > 0) && <><hr className="my-4 border-line" />
          <fieldset>
            <legend className="mb-2 text-[11px] font-bold tracking-[0.1em] text-muted uppercase">{t("Sugar")}</legend>
            <div className="space-y-2">
              {[["regular", "Regular"], ["zero", "Zero sugar"]].map(([v, l]) => (
                <label key={v} className="flex items-center gap-2.5">
                  <input type="checkbox" name="sugar" value={v} defaultChecked={sugar.includes(v)} className="h-4 w-4" /> {t(l)}
                </label>
              ))}
            </div>
          </fieldset></>}
          <hr className="my-4 border-line" />
          <label className="flex items-center justify-between font-semibold">
            {t("In stock only")} <input type="checkbox" name="instock" value="1" defaultChecked={!!params.instock} className="h-4 w-4" />
          </label>
          <button className="btn btn-dark mt-5 w-full">{t("Show results")}</button>
        </form>
      </FilterPanel>

      {/* RESULTS */}
      <div>
        <p className="mb-3 text-[12px] text-muted lg:hidden">{countLabel}</p>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 max-lg:hidden">
          <p className="text-[13px] text-muted">
            {showA}<b className="text-ink">{from}{total > from ? `–${Math.min(total, page * PAGE_SIZE)}` : ""}</b>{showB}
          </p>
          <div className="flex items-center gap-3">
            <SortSelect value={sort} options={SORTS.map(([v, l]) => ({ v, l }))} />
            <div className="flex overflow-hidden rounded-lg border border-line-2 bg-white">
              <Link aria-label={t("Grid view")} href={withParams(base, params, { view: undefined })} className={`grid h-9 w-9 place-items-center ${view === "grid" ? "bg-ink text-white" : ""}`}><LayoutGrid size={15} /></Link>
              <Link aria-label={t("List view")} href={withParams(base, params, { view: "list" })} className={`grid h-9 w-9 place-items-center ${view === "list" ? "bg-ink text-white" : ""}`}><List size={15} /></Link>
            </div>
          </div>
        </div>

        {total === 0 ? (
          <div className="card p-10 text-center">
            <p className="display text-3xl">{t("Nothing found")}</p>
            <p className="mt-2 text-muted">{search && !activeCount && !params.cat ? t("Check the spelling or try another word.") : t("Try removing a filter.")}</p>
            {search && !activeCount && !params.cat
              ? <Link href="/shop" className="btn btn-dark mt-5">{t("Browse all products")}</Link>
              : <Link href={search ? withParams(base, {}, { q: params.q }) : base} className="btn btn-dark mt-5">{t("Clear filters")}</Link>}
          </div>
        ) : view === "grid" ? (
          <ProductGrid products={products} favs={favs} cols={3} />
        ) : (
          <div className="space-y-3">
            {products.map((pr) => (
              // the whole row opens the product (stretched name link); the add button stays above it
              <div key={pr.id} className="card relative flex items-center gap-4 overflow-hidden p-3 transition-transform duration-150 has-[a:active]:scale-[0.99]">
                <span className="grid h-24 w-28 shrink-0 place-items-center rounded-xl border border-line bg-white">
                  <Image src={pr.image} alt={pr.name} width={110} height={90} className="max-h-20 w-auto object-contain" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="mb-1"><Badge badge={pr.badge} price={pr.priceCents} old={pr.oldPriceCents} /></div>
                  <Link href={`/product/${pr.slug}`} className="font-semibold after:absolute after:inset-0 after:content-[''] hover:text-orange-deep">{pr.name}<LinkPending /></Link>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-muted">{pr._count.reviews > 0 && <><Star size={12} className="fill-[#F5A524] text-[#F5A524]" /> {pr.rating.toFixed(1)} · </>}{t(pr.category.name)}</p>
                  <p className="price mt-1 text-xl sm:hidden">{fmt(cardPrice(pr))}</p>
                </div>
                <p className="price text-2xl max-sm:hidden">{fmt(cardPrice(pr))}</p>
                <div className="relative z-10">{pr.stock <= 0 && pr.variants.length ? <Link href={`/product/${pr.slug}`} className="btn btn-primary btn-sm">{t("Choose")}</Link> : <AddButton id={pr.id} disabled={pr.stock <= 0} />}</div>
              </div>
            ))}
          </div>
        )}

        {pages > 1 && (
          <nav className="mt-8 flex justify-center gap-2" aria-label={t("Pages")}>
            <Link aria-label={t("Previous page")} href={withParams(base, params, { page: String(Math.max(1, page - 1)) })} className="grid h-10 w-10 place-items-center rounded-xl border border-line-2 bg-white"><ChevronLeft size={16} className="flip-rtl" /></Link>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={withParams(base, params, { page: String(n) })} className={`grid h-10 w-10 place-items-center rounded-xl border text-[13px] font-semibold ${n === page ? "border-ink bg-ink text-white" : "border-line-2 bg-white"}`}>{n}</Link>
            ))}
            <Link aria-label={t("Next page")} href={withParams(base, params, { page: String(Math.min(pages, page + 1)) })} className="grid h-10 w-10 place-items-center rounded-xl border border-line-2 bg-white"><ChevronRight size={16} className="flip-rtl" /></Link>
          </nav>
        )}
      </div>
    </div>
  );
}
