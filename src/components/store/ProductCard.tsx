import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import { percentOff } from "@/lib/format";
import { getMoney, getT } from "@/lib/i18n/server";
import type { CardProduct } from "@/lib/store";
import { AddButton, FavButton } from "./CardButtons";

export async function Badge({ badge, price, old }: { badge: string | null; price: number; old: number | null }) {
  const t = await getT();
  const off = percentOff(price, old);
  if (badge === "SALE" || (!badge && off)) return off ? <span className="tag tag-sale">−{off}%</span> : null;
  if (!badge) return null;
  return <span className="tag tag-dark">{t(badge)}</span>;
}

export async function ProductCard({ p, fav }: { p: CardProduct; fav: boolean }) {
  const [t, fmt] = await Promise.all([getT(), getMoney()]);
  const out = p.stock <= 0;
  return (
    <article className="group flex flex-col overflow-hidden rounded-[18px] border border-line bg-white transition-shadow hover:shadow-[0_8px_30px_rgba(28,23,18,0.08)]">
      <div className="relative aspect-square overflow-hidden md:aspect-[4/3] lg:aspect-[3/2]" style={{ background: p.tint }}>
        {/* square frame on phones so the (roughly square) product photos fill the card */}
        <Link href={`/product/${p.slug}`} className="absolute inset-0 px-2 pb-2 pt-9 md:p-4 md:pt-6" aria-label={p.name}>
          {/* sized box + fill keeps tall images (e.g. Pringles) inside the frame on narrow phones */}
          <span className="relative block h-full w-full">
            <Image
              src={p.image}
              alt={p.name}
              fill
              sizes="(min-width: 1024px) 300px, (min-width: 768px) 33vw, 50vw"
              className="photo-fade object-contain transition-transform duration-300 group-hover:scale-[1.04]"
            />
          </span>
        </Link>
        <div className="absolute start-3 top-3"><Badge badge={p.badge} price={p.priceCents} old={p.oldPriceCents} /></div>
        <div className="absolute end-3 top-3"><FavButton id={p.id} active={fav} /></div>
        {out && <span className="tag tag-danger absolute bottom-3 start-3">{t("Out of stock")}</span>}
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="hidden text-[10px] font-semibold tracking-[0.12em] text-muted uppercase md:block">{t(p.category.name)}</p>
        <Link href={`/product/${p.slug}`} className="line-clamp-2 min-h-[2.6em] text-[13px] font-semibold leading-snug hover:text-orange-deep md:mt-1 md:text-[13.5px]">
          {p.name}
        </Link>
        {/* phones (design): low-stock note instead of the rating line */}
        {!out && p.stock <= 5 && <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-orange-deep md:hidden"><span className="h-1.5 w-1.5 rounded-full bg-orange" /> {t("Only {n} left", { n: p.stock })}</p>}
        <p className="mt-2 hidden items-center gap-1 text-[11px] text-muted md:flex">
          <Star size={12} className="fill-[#F5A524] text-[#F5A524]" />
          <b className="text-ink">{p.rating.toFixed(1)}</b> {t("rating")}
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <p className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-1.5">
            {p.oldPriceCents && p.oldPriceCents > p.priceCents && (
              <span className="order-first whitespace-nowrap text-[11px] text-muted line-through sm:order-last">{fmt(p.oldPriceCents)}</span>
            )}
            <span className="price whitespace-nowrap text-[19px] leading-none sm:text-[24px]">{fmt(p.priceCents)}</span>
          </p>
          <AddButton id={p.id} disabled={out} compact />
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, favs, cols = 4 }: { products: CardProduct[]; favs: string[]; cols?: 3 | 4 }) {
  return (
    <div className={`grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 ${cols === 4 ? "lg:grid-cols-4" : ""}`}>
      {products.map((p) => (
        <ProductCard key={p.id} p={p} fav={favs.includes(p.id)} />
      ))}
    </div>
  );
}
