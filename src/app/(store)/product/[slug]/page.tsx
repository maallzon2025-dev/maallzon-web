import { cache } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Check, ShieldCheck, Star, Truck } from "lucide-react";
import { db } from "@/lib/db";
import { cardSelect, favoriteIds, getDelivery, getSettings, visibleProducts } from "@/lib/store";
import { currentUser } from "@/lib/session";
import { realOptions } from "@/lib/options";
import { isBlank, shortDate } from "@/lib/format";
import { getLocale, getMoney, getT } from "@/lib/i18n/server";
import { Breadcrumbs } from "@/components/store/Breadcrumbs";
import { Gallery } from "@/components/store/Gallery";
import { PackScope, ProductBuy, SingleOnly } from "@/components/store/ProductBuy";
import { ProductGrid, Badge } from "@/components/store/ProductCard";
import { ReviewForm } from "@/components/store/ReviewForm";

type Props = { params: Promise<{ slug: string }> };

// the title and the 404 check are in ./layout.tsx (a small lookup that also runs for link prefetches)
const load = cache(async (slug: string) =>
  db.product.findUnique({
    where: { slug },
    include: {
      category: true,
      variants: { orderBy: { sortOrder: "asc" } },
      reviews: { where: { approved: true }, orderBy: { createdAt: "desc" }, take: 6 },
      _count: { select: { reviews: { where: { approved: true } } } },
    },
  }),
);

function parse<T>(s: string, fallback: T): T {
  try { return JSON.parse(s) as T; } catch { return fallback; }
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  // everything at once (the related products exclude this one by slug, so they don't wait for it)
  const [p, favs, settings, user, related, t, fmt, delivery, { lang }] = await Promise.all([
    load(slug), favoriteIds(), getSettings(), currentUser(),
    db.product.findMany({ where: { AND: [visibleProducts, { slug: { not: slug } }, { stock: { gt: 0 } }] }, select: cardSelect, orderBy: { sold: "desc" }, take: 4 }),
    getT(), getMoney(), getDelivery(), getLocale(),
  ]);
  if (!p || p.status !== "ACTIVE") notFound(); // changed since the layout's check
  const gallery = parse<string[]>(p.gallery, []);
  const images = gallery.length ? gallery : [p.image];
  // galleries saved from the admin already start with the main photo; older ones don't include it
  if (gallery.length && !images.includes(p.image) && images.length < 4) images.push(p.image);
  // Arabic texts from the admin when the store is in Arabic; English where they are still empty
  const arDetails = lang === "ar" ? parse<string[]>(p.detailsAr, []).filter((d) => !isBlank(d)) : [];
  const details = arDetails.length ? arDetails : parse<string[]>(p.details, []).filter((d) => !isBlank(d));
  const description = (lang === "ar" && p.descriptionAr.trim()) || p.description;
  const mine = user ? await db.review.findFirst({ where: { productId: p.id, userId: user.id }, orderBy: { createdAt: "asc" }, select: { rating: true, text: true } }) : null;
  // rows still holding template values like "[g]" are not shown; the table goes when none are left
  const nutrition = parse<{ name: string; per100: string; perUnit: string }[]>(p.nutrition, []).filter((n) => !isBlank(n.per100) || !isBlank(n.perUnit));
  const reviewCount = p._count.reviews;
  // payment line from the store settings: only the ways that are switched on
  const onDelivery = settings.codEnabled && settings.cardOnDelivery ? t("cash or card to the courier.")
    : settings.codEnabled ? t("cash to the courier.") : settings.cardOnDelivery ? t("card to the courier.") : null;
  const payLine = onDelivery
    ? <><b>{t("Pay on delivery")}</b> — {onDelivery}{settings.onlinePayments && <> {t("Online payment is also available.")}</>}</>
    : settings.onlinePayments ? <><b>{t("Pay online")}</b> — {t("Visa or Mastercard")}</> : null;

  return (
    <div className="container-mz pb-28 md:pb-16">
      <div className="max-md:hidden"><Breadcrumbs items={[{ label: t("Home"), href: "/" }, { label: t(p.category.name), href: `/shop/${p.category.slug}` }, { label: p.name }]} /></div>

      {/* when the product itself is sold out, an option that is in stock is chosen */}
      <PackScope initial={p.stock > 0 ? undefined : realOptions(p.variants).find((v) => v.stock > 0)?.id}>
      <section className="grid gap-5 md:gap-8 lg:grid-cols-2">
        <Gallery
          images={images}
          name={p.name}
          productId={p.id}
          fav={favs.includes(p.id)}
          badges={<>
            <SingleOnly><Badge badge={p.badge === "SALE" ? "SALE" : null} price={p.priceCents} old={p.oldPriceCents} /></SingleOnly>
            {p.bestSeller && <span className="tag tag-dark">{t("Bestseller")}</span>}
            {p.badge && p.badge !== "SALE" && p.badge !== "Bestseller" && <span className="tag tag-dark">{t(p.badge)}</span>}
          </>}
        />
        <div>
          <Link href={`/shop/${p.category.slug}`} className="tag tag-peach !text-[10px] tracking-[0.1em] uppercase">{t(p.category.name)}</Link>
          <h1 className="display mt-3 text-[32px] leading-[0.95] sm:text-[48px]">{p.name}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-[12px]">
            {/* stars only once real (approved) reviews exist */}
            {reviewCount > 0 && <>
              <span className="flex">{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={13} className={n <= Math.round(p.rating) ? "fill-[#F5A524] text-[#F5A524]" : "text-line-2"} />)}</span>
              <b>{p.rating.toFixed(1)}</b>
              <a href="#reviews" className="font-semibold text-orange-deep underline">{t("Read reviews")}</a>
              <span className="text-muted">·</span>
            </>}
            <span className="text-muted">{t("SKU: {sku}", { sku: p.sku })}</span>
          </p>
          <ProductBuy
            productId={p.id}
            basePrice={p.priceCents}
            baseOld={p.oldPriceCents}
            stock={p.stock}
            fav={favs.includes(p.id)}
            optionName={p.optionName}
            optionBase={p.optionBase}
            isOpen={settings.isOpen}
            variants={p.variants.map((v) => ({ id: v.id, group: v.group, name: v.name, priceCents: v.priceCents, stock: v.stock }))}
          >
            <p className="mt-4 max-w-[520px] text-[14px] leading-relaxed text-muted"><bdi>{description}</bdi></p>
          </ProductBuy>
          <div className="card mt-5 divide-y divide-line text-[12px]">
            <p className="flex items-center gap-3 p-4"><Truck size={16} className="text-orange-deep" /><span><b>{t("Delivery")}</b> — {isBlank(settings.city) ? t("fast delivery.") : t("fast delivery in {city}.", { city: t(settings.city) })}{!isBlank(delivery.time) && <> <bdi>{t(delivery.time)}</bdi>.</>} {delivery.feeCents ? <>{t("Fee {amount}.", { amount: fmt(delivery.feeCents) })}{delivery.freeOverCents != null && <> {t("Free over {amount}.", { amount: fmt(delivery.freeOverCents) })}</>}</> : t("Free delivery.")}</span></p>
            {payLine && <p className="flex items-center gap-3 p-4"><ShieldCheck size={16} className="text-orange-deep" /><span>{payLine}</span></p>}
          </div>
        </div>
      </section>
      </PackScope>

      <section className={`mt-10 grid gap-5 ${nutrition.length ? "lg:grid-cols-2" : ""}`}>
        <div className="card p-6 sm:p-7">
          <h2 className="display text-[28px]">{t("About this product")}</h2>
          <p className="mt-3 text-[13px] leading-relaxed text-muted"><bdi>{description}</bdi></p>
          <ul className={`space-y-2 text-[13px] ${details.length ? "mt-4" : ""}`}>
            {details.map((d) => <li key={d} className="flex items-center gap-2"><Check size={14} className="shrink-0 text-orange-deep" /> <bdi>{d}</bdi></li>)}
          </ul>
        </div>
        {nutrition.length > 0 && (
          <div className="card p-6 sm:p-7">
            <h2 className="display text-[28px]">{t("Nutrition facts")}</h2>
            <table className="mt-4 w-full text-[13px]">
              <thead>
                <tr className="border-b border-line text-start text-[11px] text-muted"><th className="py-2 text-start font-medium">{t("Nutrient")}</th><th className="py-2 text-end font-medium">{t("Per 100 ml")}</th><th className="py-2 text-end font-medium">{t("Per can")}</th></tr>
              </thead>
              <tbody>
                {nutrition.map((n) => (
                  <tr key={n.name} className="border-b border-line last:border-0"><td className="py-2.5">{n.name}</td><td className="py-2.5 text-end text-muted">{isBlank(n.per100) ? "—" : n.per100}</td><td className="py-2.5 text-end text-muted">{isBlank(n.perUnit) ? "—" : n.perUnit}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section id="reviews" className="card mt-5 scroll-mt-6 p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="display text-[28px]">{t("Reviews")} {reviewCount > 0 && <bdi dir="ltr" className="text-orange-deep">{p.rating.toFixed(1)} / 5</bdi>}</h2>
          <ReviewForm productId={p.id} signedIn={!!user} signInHref={`/signin?next=${encodeURIComponent(`/product/${p.slug}`)}`} mine={mine} />
        </div>
        {reviewCount === 0 ? (
          <p className="mt-4 text-[13px] text-muted">{t("No reviews yet — be the first.")}</p>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {p.reviews.map((r) => (
              <div key={r.id} className="rounded-2xl bg-cream p-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-orange text-[13px] font-bold text-white">{r.name[0]?.toUpperCase()}</span>
                  <span>
                    <b className="block text-[13px]"><bdi>{r.name}</bdi></b>
                    <span className="block text-[11px] text-muted">{shortDate(r.createdAt, lang)} · {t("Customer")} · {"★".repeat(r.rating)}</span>
                  </span>
                </div>
                <p className="mt-3 text-[13px]"><bdi>{r.text}</bdi></p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-12">
        <h2 className="display mb-5 text-[36px]">{t("You may also like")}</h2>
        <ProductGrid products={related} favs={favs} />
      </section>
    </div>
  );
}
