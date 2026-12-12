import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { withParams, type CatalogParams } from "@/lib/catalog";
import { Catalog } from "./Catalog";
import { Breadcrumbs } from "./Breadcrumbs";
import { PhoneBar } from "./PhoneChrome";
import { Search } from "lucide-react";

export function ShopShell({
  title, description, image, base, sp, fixedCat, drinks,
}: { title: string; description: string | null; image: string | null; base: string; sp: CatalogParams; fixedCat?: string; drinks?: boolean }) {
  const first = title.split(" ")[0].toLowerCase();
  const short = first === "all" ? "" : first; // "All products" page: chip reads "All", not "All all"
  const chips: [string, Record<string, string | undefined>, boolean][] = drinks
    ? [
        [`All ${short}`.trim(), { sugar: undefined, size: undefined, deals: undefined }, !sp.sugar && !sp.size && !sp.deals],
        ["Original", { sugar: "regular", size: undefined }, sp.sugar === "regular"],
        ["Zero sugar", { sugar: "zero", size: undefined }, sp.sugar === "zero"],
        ["Deals", { deals: "1", sugar: undefined, size: undefined }, !!sp.deals],
        ["330 ml", { size: "330", sugar: undefined }, sp.size === "330"],
        ["500 ml", { size: "500", sugar: undefined }, sp.size === "500"],
        ["Packs & boxes", { size: "PACK", sugar: undefined }, sp.size === "PACK"],
      ]
    : [
        [`All ${short}`.trim(), { deals: undefined, instock: undefined }, !sp.deals && !sp.instock],
        ["Deals", { deals: "1" }, !!sp.deals],
        ["In stock", { instock: "1" }, !!sp.instock],
      ];
  return (
    <div className="container-mz pb-16">
      <PhoneBar title={title} back="/" right={<Link href="/search" aria-label="Search" className="grid h-10 w-10 place-items-center"><Search size={21} /></Link>} />
      <div className="max-md:hidden"><Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Shop", href: "/shop" }, { label: title }]} /></div>
      <section className="relative flex min-h-[150px] items-center overflow-hidden rounded-[22px] bg-orange px-7 py-7 text-white max-md:hidden sm:px-10">
        <div className="relative z-10 max-w-[480px]">
          <h1 className="display text-[44px] sm:text-[56px]">{title}</h1>
          {description && <p className="mt-2 text-[14px] text-white/90">{description}</p>}
        </div>
        {image && (
          <Image src={image} alt="" width={523} height={206} className="absolute right-6 top-1/2 hidden h-[80%] w-auto -translate-y-1/2 object-contain lg:block" />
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
