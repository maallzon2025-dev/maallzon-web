import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import { percentOff } from "@/lib/format";
import { getMoney, getT } from "@/lib/i18n/server";
import { LOW_STOCK_SHOWN } from "@/lib/stock";
import { cardPrice, type CardProduct } from "@/lib/store";
import { AddButton, FavButton } from "./CardButtons";
import { LinkPending } from "./LinkPending";

export async function Badge({ badge, price, old }: { badge: string | null; price: number; old: number | null }) {
  const t = await getT();
  const off = percentOff(price, old);
  if (badge === "SALE" || (!badge && off)) return off ? <span dir="ltr" className="tag tag-sale">−{off}%</span> : null;
  if (!badge) return null;
  return <span className="tag tag-dark">{t(badge)}</span>;
}

export async function ProductCard({ p, fav }: { p: CardProduct; fav: boolean }) {
  const [t, fmt] = await Promise.all([getT(), getMoney()]);
  const out = p.stock <= 0 && !p.variants.length;
  const choose = p.stock <= 0 && !out; // only its options are left: they are picked on the product page
  // labels sit under the photo, not on it: text badges above the name, the discount next to the old price
  const label = p.badge && p.badge !== "SALE" ? p.badge : null;
  const price = cardPrice(p);
  const off = choose ? 0 : percentOff(p.priceCents, p.oldPriceCents);
  return (
    // the whole card opens the product: the name link is stretched over it (after:inset-0);
    // the heart and + buttons sit above that layer (z-10) so they keep working
    <article className="group relative flex flex-col overflow-hidden rounded-[18px] border border-line bg-white transition-[box-shadow,transform] duration-150 hover:shadow-[0_8px_30px_rgba(28,23,18,0.08)] has-[a:active]:scale-[0.98]">
      <div className="relative aspect-square overflow-hidden bg-white md:aspect-[4/3] lg:aspect-[3/2]">
        {/* square frame on phones so the (roughly square) product photos fill the card;
            sized box + fill keeps tall images (e.g. Pringles) inside the frame on narrow phones; photos are centred */}
        <span className="absolute inset-3 md:inset-4">
          <Image
            src={p.image}
            alt={p.name}
            fill
            sizes="(min-width: 1024px) 300px, (min-width: 768px) 33vw, 50vw"
            className={`object-contain transition-transform duration-300 group-hover:scale-[1.04] ${out ? "opacity-50" : ""}`}
          />
        </span>
        <div className="absolute end-3 top-3 z-10"><FavButton id={p.id} active={fav} /></div>
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="flex min-h-[20px] items-center gap-2">
          {out && <span className="rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-bold leading-tight text-danger">{t("Out of stock")}</span>}
          {off > 0 && <span dir="ltr" className="rounded-full bg-orange px-2 py-0.5 text-[10px] font-bold leading-tight text-white">−{off}%</span>}
          {label && <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold leading-tight text-white">{t(label)}</span>}
          <p className="hidden truncate text-[10px] font-semibold tracking-[0.12em] text-muted uppercase md:block">{t(p.category.name)}</p>
        </div>
        <Link href={`/product/${p.slug}`} className="mt-1 line-clamp-2 min-h-[2.6em] text-[13px] font-semibold leading-snug after:absolute after:inset-0 after:content-[''] hover:text-orange-deep md:text-[13.5px]">
          {p.name}
          <LinkPending />
        </Link>
        {/* phones (design): low-stock note instead of the rating line */}
        {p.stock > 0 && p.stock <= LOW_STOCK_SHOWN && <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-orange-deep md:hidden"><span className="h-1.5 w-1.5 rounded-full bg-orange" /> {t("Only {n} left", { n: p.stock })}</p>}
        {/* the rating shows only once real (approved) reviews exist */}
        {p._count.reviews > 0 && (
          <p className="mt-2 hidden items-center gap-1 text-[11px] text-muted md:flex">
            <Star size={12} className="fill-[#F5A524] text-[#F5A524]" />
            <b className="text-ink">{p.rating.toFixed(1)}</b> {t("rating")}
          </p>
        )}
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <p className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-1.5">
            {!choose && p.oldPriceCents && p.oldPriceCents > p.priceCents && (
              <span className="order-first whitespace-nowrap text-[11px] text-muted line-through sm:order-last">{fmt(p.oldPriceCents)}</span>
            )}
            <span className="price whitespace-nowrap text-[19px] leading-none sm:text-[24px]">{fmt(price)}</span>
          </p>
          <div className="relative z-10">{choose ? <Link href={`/product/${p.slug}`} className="btn btn-primary btn-sm !rounded-full !px-3 !py-2 !text-[12px]">{t("Choose")}</Link> : <AddButton id={p.id} disabled={out} compact />}</div>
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
