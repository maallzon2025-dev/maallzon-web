import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { listingFacets, withParams, type CatalogParams } from "@/lib/catalog";
import { Catalog } from "./Catalog";
import { Breadcrumbs } from "./Breadcrumbs";
import { PhoneBar } from "./PhoneChrome";
import { Search } from "lucide-react";
import { getLocale, getT } from "@/lib/i18n/server";

export async function ShopShell({
  title, description, image, base, sp, fixedCat,
}: { title: string; description: string | null; image: string | null; base: string; sp: CatalogParams; fixedCat?: string }) {
  // drink chips only for the sizes and sugar kinds this listing really has
  const [t, { lang }, facets] = await Promise.all([getT(), getLocale(), listingFacets(fixedCat)]);
  const has = (s: string) => facets.sizes.includes(s);
  const first = title.split(" ")[0].toLowerCase();
  const short = first === "all" ? "" : first; // "All products" page: chip reads "All", not "All all"
  // chip "All energy" in English; in Arabic the whole (translated) title reads naturally after "All"
  const allLabel = short ? t("All {name}", { name: lang === "ar" ? t(title) : short }) : t("All");
  const chips: [string, Record<string, string | undefined>, boolean][] = facets.sizes.length
    ? [
        [allLabel, { sugar: undefined, size: undefined, deals: undefined }, !sp.sugar && !sp.size && !sp.deals],
        ...(facets.sugar ? [
          [t("Original"), { sugar: "regular", size: undefined }, sp.sugar === "regular"],
          [t("Zero sugar"), { sugar: "zero", size: undefined }, sp.sugar === "zero"],
        ] as [string, Record<string, string | undefined>, boolean][] : []),
        [t("Deals"), { deals: "1", sugar: undefined, size: undefined }, !!sp.deals],
        ...([["250", "250 ml"], ["330", "330 ml"], ["500", "473–500 ml"], ["PACK", "Packs & boxes"]] as const).filter(([v]) => has(v))
          .map(([v, l]) => [t(l), { size: v, sugar: undefined }, sp.size === v] as [string, Record<string, string | undefined>, boolean]),
      ]
    : [
        [allLabel, { deals: undefined, instock: undefined }, !sp.deals && !sp.instock],
        [t("Deals"), { deals: "1" }, !!sp.deals],
        [t("In stock"), { instock: "1" }, !!sp.instock],
      ];
  return (
    <div className="container-mz pb-16">
      <PhoneBar title={t(title)} back="/" right={<Link href="/search" aria-label={t("Search")} className="grid h-10 w-10 place-items-center"><Search size={21} /></Link>} />
      <div className="max-md:hidden"><Breadcrumbs items={[{ label: t("Home"), href: "/" }, { label: t("Shop"), href: "/shop" }, { label: t(title) }]} /></div>
      <section className="relative flex min-h-[150px] items-center overflow-hidden rounded-[22px] bg-orange px-7 py-7 text-white max-md:hidden sm:px-10">
        <div className="relative z-10 max-w-[480px]">
          <h1 className="display text-[44px] sm:text-[56px]">{t(title)}</h1>
          {description && <p className="mt-2 text-[14px] text-white/90">{description}</p>}
        </div>
        {image && (
          <Image src={image} alt="" width={523} height={206} className="absolute end-6 top-1/2 hidden h-[80%] w-auto -translate-y-1/2 object-contain lg:block" />
        )}
      </section>
      <div className="no-scrollbar -mx-4 my-3 flex gap-2 overflow-x-auto px-4 md:mx-0 md:my-5 md:px-0">
        {chips.map(([label, patch, active]) => (
          <Link
            key={label}
            href={withParams(base, sp, { ...patch, page: undefined })}
            className={`whitespace-nowrap rounded-full border px-4 py-2 text-[12px] font-medium ${active ? "border-ink bg-ink text-white" : "border-line-2 bg-white hover:border-ink"}`}
          >
            {label}
          </Link>
        ))}
      </div>
      <Suspense>
        <Catalog base={base} params={sp} fixedCat={fixedCat} />
      </Suspense>
    </div>
  );
}
