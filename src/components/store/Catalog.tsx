import Link from "next/link";
import { FilterPanel } from "./FilterPanel";
import Image from "next/image";
import { ChevronLeft, ChevronRight, LayoutGrid, List, SlidersHorizontal, Star } from "lucide-react";
import { db } from "@/lib/db";
import { PAGE_SIZE, SORTS, searchCatalog, withParams, type CatalogParams } from "@/lib/catalog";
import { favoriteIds } from "@/lib/store";
import { money } from "@/lib/format";
import { ProductGrid, Badge } from "./ProductCard";
import { AddButton } from "./CardButtons";
import { SortSelect } from "./SortSelect";
import { FilterButton } from "./PhoneChrome";

const arr = (v?: string | string[]) => (v == null ? [] : Array.isArray(v) ? v : [v]);

export async function Catalog({ base, params, fixedCat }: { base: string; params: CatalogParams; fixedCat?: string }) {
  const p = { ...params, cat: fixedCat ?? params.cat };
  const [{ total, products, page, pages }, favs, cats] = await Promise.all([
    searchCatalog(p),
    favoriteIds(),
    db.category.findMany({ where: { visible: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const sizes = arr(params.size);
  const sugar = arr(params.sugar);
  const view = params.view === "list" ? "list" : "grid";
  const activeCount = [params.min, params.max, params.instock, params.deals].filter(Boolean).length + sizes.length + sugar.length;
  const from = total ? (page - 1) * PAGE_SIZE + 1 : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[230px_1fr]">
      {/* phones & tablets (design): Filters button + sort side by side */}
      <div className="-mb-3 flex items-center gap-2 lg:hidden">
        <FilterButton count={activeCount} />
        <div className="flex-1 [&_label]:block [&_label]:text-[0px] [&_select]:!h-11 [&_select]:!w-full [&_select]:!rounded-xl"><SortSelect value={params.sort ?? "popular"} options={SORTS.map(([v, l]) => ({ v, l }))} /></div>
      </div>
      {/* FILTERS */}
      <FilterPanel active={activeCount}>
        <summary className="flex cursor-pointer list-none items-center justify-between p-4 group-open:pb-0 sm:p-5 sm:group-open:pb-0 lg:cursor-default [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2 text-[15px] font-bold"><SlidersHorizontal size={16} /> Filters{activeCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-orange px-1 text-[10px] text-white">{activeCount}</span>}</span>
          <span className="flex items-center gap-4">
            <Link href={base} className="text-[12px] font-semibold text-orange-deep">Clear all</Link>
            <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-[#F1ECE7] text-[18px] leading-none lg:hidden">×</span>
          </span>
        </summary>
        <form action={base} className="p-5 pt-4 text-[13px]">
          {params.q && <input type="hidden" name="q" value={params.q} />}
          {params.sort && <input type="hidden" name="sort" value={params.sort} />}
          {params.view && <input type="hidden" name="view" value={params.view} />}
          <fieldset>
            <legend className="mb-2 text-[11px] font-bold tracking-[0.1em] text-muted uppercase">Category</legend>
            <div className="space-y-2">
              {cats.filter((c) => c.showInMenu).map((c) => (
                <Link key={c.id} href={withParams(`/shop/${c.slug}`, params, { page: undefined })} className="flex items-center gap-2.5">
                  <span className={`grid h-4 w-4 place-items-center rounded-full border-2 ${p.cat === c.slug ? "border-orange-deep" : "border-line-2"}`}>
                    {p.cat === c.slug && <span className="h-2 w-2 rounded-full bg-orange-deep" />}
                  </span>
                  {c.name}
                </Link>
              ))}
            </div>
          </fieldset>
          <hr className="my-4 border-line" />
          <fieldset>
            <legend className="mb-2 text-[11px] font-bold tracking-[0.1em] text-muted uppercase">Price</legend>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] text-muted">Min
                <input name="min" inputMode="decimal" defaultValue={params.min} placeholder="AED 0" className="field mt-1 !py-2" />
              </label>
              <label className="text-[11px] text-muted">Max
                <input name="max" inputMode="decimal" defaultValue={params.max} placeholder="AED 50" className="field mt-1 !py-2" />
              </label>
            </div>
          </fieldset>
          <hr className="my-4 border-line" />
          <fieldset>
            <legend className="mb-2 text-[11px] font-bold tracking-[0.1em] text-muted uppercase">Can size</legend>
            <div className="space-y-2">
              {[["250", "250 ml"], ["330", "330 ml"], ["500", "500 ml"], ["PACK", "Packs (6, 12, 24)"]].map(([v, l]) => (
                <label key={v} className="flex items-center gap-2.5">
                  <input type="checkbox" name="size" value={v} defaultChecked={sizes.includes(v)} className="h-4 w-4" /> {l}
                </label>
              ))}
            </div>
          </fieldset>
          <hr className="my-4 border-line" />
          <fieldset>
            <legend className="mb-2 text-[11px] font-bold tracking-[0.1em] text-muted uppercase">Sugar</legend>
            <div className="space-y-2">
              {[["regular", "Regular"], ["zero", "Zero sugar"]].map(([v, l]) => (
                <label key={v} className="flex items-center gap-2.5">
                  <input type="checkbox" name="sugar" value={v} defaultChecked={sugar.includes(v)} className="h-4 w-4" /> {l}
                </label>
              ))}
            </div>
          </fieldset>
          <hr className="my-4 border-line" />
          <label className="flex items-center justify-between font-semibold">
            In stock only <input type="checkbox" name="instock" value="1" defaultChecked={!!params.instock} className="h-4 w-4" />
          </label>
          <button className="btn btn-dark mt-5 w-full">Show results</button>
        </form>
      </FilterPanel>

      {/* RESULTS */}
      <div>
        <p className="mb-3 text-[12px] text-muted lg:hidden">{total} products</p>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 max-lg:hidden">
          <p className="text-[13px] text-muted">
            Showing <b className="text-ink">{from}{total > from ? `–${Math.min(total, page * PAGE_SIZE)}` : ""}</b> of {total} products
          </p>
          <div className="flex items-center gap-3">
            <SortSelect value={params.sort ?? "popular"} options={SORTS.map(([v, l]) => ({ v, l }))} />
            <div className="flex overflow-hidden rounded-lg border border-line-2 bg-white">
              <Link aria-label="Grid view" href={withParams(base, params, { view: undefined })} className={`grid h-9 w-9 place-items-center ${view === "grid" ? "bg-ink text-white" : ""}`}><LayoutGrid size={15} /></Link>
              <Link aria-label="List view" href={withParams(base, params, { view: "list" })} className={`grid h-9 w-9 place-items-center ${view === "list" ? "bg-ink text-white" : ""}`}><List size={15} /></Link>
            </div>
          </div>
        </div>

        {total === 0 ? (
          <div className="card p-10 text-center">
            <p className="display text-3xl">Nothing found</p>
            <p className="mt-2 text-muted">Try removing a filter.</p>
            <Link href={base} className="btn btn-dark mt-5">Clear filters</Link>
          </div>
        ) : view === "grid" ? (
          <ProductGrid products={products} favs={favs} cols={3} />
        ) : (
          <div className="space-y-3">
            {products.map((pr) => (
              <div key={pr.id} className="card flex items-center gap-4 p-3">
                <Link href={`/product/${pr.slug}`} className="relative grid h-24 w-28 shrink-0 place-items-center rounded-xl" style={{ background: pr.tint }}>
                  <Image src={pr.image} alt={pr.name} width={110} height={90} className="max-h-20 w-auto object-contain" />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="mb-1"><Badge badge={pr.badge} price={pr.priceCents} old={pr.oldPriceCents} /></div>
                  <Link href={`/product/${pr.slug}`} className="font-semibold hover:text-orange-deep">{pr.name}</Link>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-muted"><Star size={12} className="fill-[#F5A524] text-[#F5A524]" /> {pr.rating.toFixed(1)} · {pr.category.name}</p>
                </div>
                <p className="price text-2xl">{money(pr.priceCents)}</p>
                <AddButton id={pr.id} disabled={pr.stock <= 0} />
              </div>
            ))}
          </div>
        )}

        {pages > 1 && (
          <nav className="mt-8 flex justify-center gap-2" aria-label="Pages">
            <Link aria-label="Previous page" href={withParams(base, params, { page: String(Math.max(1, page - 1)) })} className="grid h-10 w-10 place-items-center rounded-xl border border-line-2 bg-white"><ChevronLeft size={16} /></Link>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={withParams(base, params, { page: String(n) })} className={`grid h-10 w-10 place-items-center rounded-xl border text-[13px] font-semibold ${n === page ? "border-ink bg-ink text-white" : "border-line-2 bg-white"}`}>{n}</Link>
            ))}
            <Link aria-label="Next page" href={withParams(base, params, { page: String(Math.min(pages, page + 1)) })} className="grid h-10 w-10 place-items-center rounded-xl border border-line-2 bg-white"><ChevronRight size={16} /></Link>
          </nav>
        )}
      </div>
    </div>
  );
}
