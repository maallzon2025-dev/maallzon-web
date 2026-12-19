import Image from "next/image";
import Link from "next/link";
import { InstagramIcon } from "@/components/icons";
import { ArrowRight, BadgeCheck, Box, CreditCard, MessageCircle, ShoppingBag, Truck, Wallet } from "lucide-react";
import { db } from "@/lib/db";
import { cardSelect, favoriteIds, getSettings, menuCategories, visibleProducts, soldOutLast } from "@/lib/store";
import { ProductGrid } from "@/components/store/ProductCard";
import { SectionHead } from "@/components/store/Section";
import { BannerCarousel } from "@/components/store/BannerCarousel";
import { NewsletterForm } from "@/components/store/Forms";
import { isBlank } from "@/lib/format";
import { getLocale, getT } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

// the two fixed rows of the phone home; products of every other category get a third row
const ENERGY = ["energy-drinks", "packs-deals"];
const SNACKS = ["snacks-chips", "sweets-bars", "nuts-healthy"];

const THEME: Record<string, string> = {
  orange: "bg-orange text-white",
  dark: "bg-ink text-white",
  peach: "bg-peach text-ink",
};

function Lines({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((l, i) => (
        <bdi key={i} className="block rtl:text-right">{l}</bdi>
      ))}
    </>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ best?: string }> }) {
  const { best = "" } = await searchParams;
  // all queries at once (the phone rows used to wait for the first batch)
  const [t, { lang }, allBanners, categories, bestSellers, newArrivals, favs, settings, phoneEnergy, phoneSnacks, phoneMore, bestCats] = await Promise.all([
    getT(),
    getLocale(),
    db.banner.findMany({ where: { live: true, OR: [{ startsAt: null }, { startsAt: { lte: new Date() } }] }, orderBy: { sortOrder: "asc" } }),
    menuCategories(),
    db.product.findMany({
      where: { AND: [visibleProducts, { bestSeller: true }, best ? { category: { slug: best } } : {}] },
      select: cardSelect, orderBy: { sold: "desc" }, take: 8,
    }),
    db.product.findMany({ where: { AND: [visibleProducts, { isNew: true }] }, select: cardSelect, orderBy: { createdAt: "desc" }, take: 4 }),
    favoriteIds(),
    getSettings(),
    // phone home (design): two product rows instead of the desktop sections
    db.product.findMany({ where: { AND: [visibleProducts, { category: { slug: { in: ENERGY } } }] }, select: cardSelect, orderBy: { sold: "desc" }, take: 6 }),
    db.product.findMany({ where: { AND: [visibleProducts, { category: { slug: { in: SNACKS } } }] }, select: cardSelect, orderBy: { sold: "desc" }, take: 6 }),
    db.product.findMany({ where: { AND: [visibleProducts, { category: { slug: { notIn: [...ENERGY, ...SNACKS] } } }] }, select: cardSelect, orderBy: [{ createdAt: "desc" }, { id: "asc" }], take: 6 }),
    db.category.findMany({ where: { visible: true, products: { some: { AND: [visibleProducts, { bestSeller: true }] } } }, orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
  ]);
  // sold-out products (shown when "hide when out of stock" is off) go to the end of each row
  for (const list of [bestSellers, newArrivals, phoneEnergy, phoneSnacks, phoneMore]) list.splice(0, list.length, ...soldOutLast(list));
  // Arabic banner texts from the admin; each falls back to the English one
  const banners = allBanners.map((b) => lang !== "ar" ? b : {
    ...b, eyebrow: b.eyebrowAr || b.eyebrow, title: b.titleAr || b.title, subtitle: b.subtitleAr || b.subtitle,
    linkLabel: b.linkLabelAr || t(b.linkLabel),
  });
  const slides = [...banners.filter((b) => b.slot === "HERO"), ...banners.filter((b) => b.slot === "SIDE")]
    .map((b) => ({ id: b.id, eyebrow: b.eyebrow, title: b.title, href: b.href, linkLabel: b.linkLabel, image: b.image, theme: b.theme }));
  const hero = banners.find((b) => b.slot === "HERO");
  const side = banners.filter((b) => b.slot === "SIDE").slice(0, 2);
  const ig = settings.instagram.replace(/^@/, "");

  return (
    <div className="pb-16">
      {/* ---------- PHONE (design: "Store on the phone — Home") ---------- */}
      <div className="md:hidden">
        <section className="container-mz pt-3">
          <BannerCarousel slides={slides} />
        </section>

        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-4">
          {[
            [Truck, isBlank(settings.city) ? t("Fast delivery") : t("Fast delivery · {city}", { city: t(settings.city) })],
            [Wallet, t("Pay on delivery")],
            [BadgeCheck, t("100% original")],
          ].map(([Icon, label]) => {
            const I = Icon as typeof Truck;
            return (
              <span key={label as string} className="flex shrink-0 items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2 text-[11.5px] font-semibold">
                <I size={14} className="text-orange-deep" /> {label as string}
              </span>
            );
          })}
        </div>

        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-4">
          {[
            ["All", "/shop"], ...categories.map((c) => [c.name, `/shop/${c.slug}`]), ["Deals", "/shop?deals=1"],
          ].map(([label, href], i) => (
            <Link key={href} href={href} className={`shrink-0 rounded-full border px-4 py-2 text-[13px] font-medium ${i === 0 ? "border-ink bg-ink text-white" : "border-line-2 bg-white"}`}>{t(label)}</Link>
          ))}
        </div>

        {phoneEnergy.length > 0 && (
          <section className="container-mz mt-6">
            <div className="mb-3 flex items-end justify-between">
              <h2 className="display text-[26px]">{t("Energy drinks")}</h2>
              <Link href="/shop/energy-drinks" className="text-[13px] font-semibold text-orange-deep">{t("View all")} <span className="inline-block flip-rtl">→</span></Link>
            </div>
            <ProductGrid products={phoneEnergy} favs={favs} />
          </section>
        )}

        <section className="container-mz mt-5">
          <Link href="/shop/packs-deals" className="relative flex h-[104px] items-center overflow-hidden rounded-[20px] bg-ink px-4 text-white">
            <div className="relative z-10">
              <p className="text-[10px] font-bold tracking-[0.14em] text-volt uppercase">{t("Packs & boxes")}</p>
              <p className="display mt-1 text-[24px] leading-[0.95]">{t("Buy more.")}<br />{t("Pay less.")}</p>
            </div>
            <Image src="/img/build-box.png" alt="" width={1594} height={343} className="absolute bottom-1.5 start-[53%] h-[80%] w-auto max-w-none" />
          </Link>
        </section>

        {phoneSnacks.length > 0 && (
          <section className="container-mz mt-6">
            <div className="mb-3 flex items-end justify-between">
              <h2 className="display text-[26px]">{t("Snacks & sweets")}</h2>
              <Link href="/shop/snacks-chips" className="text-[13px] font-semibold text-orange-deep">{t("View all")} <span className="inline-block flip-rtl">→</span></Link>
            </div>
            <ProductGrid products={phoneSnacks} favs={favs} />
          </section>
        )}

        {phoneMore.length > 0 && (
          <section className="container-mz mt-6">
            <div className="mb-3 flex items-end justify-between">
              <h2 className="display text-[26px]">{t("More in our store")}</h2>
              <Link href="/shop" className="text-[13px] font-semibold text-orange-deep">{t("View all")} <span className="inline-block flip-rtl">→</span></Link>
            </div>
            <ProductGrid products={phoneMore} favs={favs} />
          </section>
        )}
      </div>

      {/* ---------- TABLET & DESKTOP ---------- */}
      <div className="hidden md:block">
      {/* HERO */}
      <section className="container-mz grid grid-cols-[minmax(0,1fr)] gap-3 pt-4 sm:gap-4 sm:pt-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {hero && (
          <div className={`relative overflow-hidden rounded-[24px] ${THEME[hero.theme] ?? THEME.orange}`}>
            <div className="pointer-events-none absolute -end-24 -top-24 h-[520px] w-[520px] rounded-full bg-white/[0.07]" />
            <div className="pointer-events-none absolute -bottom-40 end-40 h-[360px] w-[360px] rounded-full border-[40px] border-black/[0.06]" />
            <div className="relative grid items-center gap-4 p-6 sm:p-8 md:grid-cols-[1.05fr_1fr] md:p-9">
              <div>
                {hero.eyebrow && <span className="tag tag-dark !px-3 !py-1.5 !text-[10px] tracking-[0.14em] uppercase"><bdi>{hero.eyebrow}</bdi></span>}
                <h1 className="display relative z-10 mt-4 text-[42px] sm:mt-5 sm:text-[60px] md:text-[66px]"><Lines text={hero.title} /></h1>
                <p className={`relative z-10 mt-3 max-w-[56%] text-[13px] leading-relaxed sm:mt-5 sm:text-[14px] md:max-w-[360px] ${hero.theme === "peach" ? "text-ink/75" : "opacity-90"}`}><bdi>{hero.subtitle}</bdi></p>
                <div className="relative z-10 mt-5 flex flex-wrap gap-2.5 sm:mt-6 sm:gap-3">
                  <Link href={hero.href} className="btn btn-dark !px-5 !py-3 sm:!px-6"><bdi>{hero.linkLabel}</bdi> <ArrowRight size={16} className="flip-rtl" /></Link>
                  <Link href="/shop?deals=1" className="btn bg-white text-ink !px-5 !py-3 hover:bg-cream sm:!px-6">{t("View deals")}</Link>
                </div>
              </div>
              <div className="pointer-events-none absolute end-3 top-16 w-[36%] max-w-[200px] min-[400px]:w-[40%] sm:end-6 sm:top-20 md:pointer-events-auto md:relative md:end-auto md:top-auto md:mx-auto md:w-full md:max-w-[420px]">
                <Image src={hero.image} alt="" width={568} height={475} sizes="(max-width: 767px) 1vw, 420px" preload loading="eager" fetchPriority="high" className="h-auto w-full [mask-image:radial-gradient(ellipse_at_center,#000_62%,transparent_78%)]" />
              </div>
            </div>
          </div>
        )}
        <div className="grid gap-4">
          {side.map((b) => (
            <Link key={b.id} href={b.href} className={`group relative flex min-h-[140px] items-center overflow-hidden rounded-[24px] p-5 sm:min-h-[170px] sm:p-6 ${THEME[b.theme] ?? THEME.orange}`}>
              <div className="relative z-10 max-w-[56%]">
                <p className={`eyebrow ${b.theme === "dark" ? "!text-volt" : ""}`}><bdi>{b.eyebrow}</bdi></p>
                <h3 className="display mt-2 text-[26px] sm:text-[30px] lg:max-xl:text-[26px]"><Lines text={b.title} /></h3>
                <p className={`mt-3 text-[13px] font-semibold ${b.theme === "dark" ? "text-volt" : "text-orange-deep"}`}><bdi>{b.linkLabel}</bdi> <span className="inline-block flip-rtl">→</span></p>
              </div>
              <Image src={b.image} alt="" width={300} height={240} className="absolute bottom-0 end-0 h-[92%] w-auto max-w-[44%] object-contain object-bottom rtl:h-[78%] transition-transform duration-300 group-hover:scale-105 [mask-image:linear-gradient(to_right,transparent,#000_14%)]" />
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section className="container-mz mt-5">
        {/* phones/tablets: equal cards in a swipeable row; desktop: one card with four columns */}
        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-4 lg:overflow-visible lg:rounded-[18px] lg:border lg:border-line lg:bg-white lg:p-5">
          {[
            [Truck, t("Fast delivery"), isBlank(settings.city) ? t("Straight to your door") : t("Across {city}", { city: t(settings.city) })],
            [CreditCard, t("Pay your way"), t("Card or cash on delivery")],
            [Box, t("Packs & boxes"), t("Better price on 6, 12 and 24")],
            [MessageCircle, t("Real support"), t("Message us any time")],
          ].map(([Icon, title, s]) => {
            const I = Icon as typeof Truck;
            return (
              <div key={title as string} className="flex w-[74%] max-w-[300px] shrink-0 snap-start items-center gap-3 rounded-[18px] border border-line bg-white p-4 sm:w-[42%] lg:w-auto lg:max-w-none lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-peach text-orange-deep"><I size={19} /></span>
                <span>
                  <b className="block text-[13px]">{title as string}</b>
                  <span className="block text-[12px] text-muted">{s as string}</span>
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="container-mz mt-14">
        <SectionHead eyebrow={t("Categories")} title={t("Shop by category")} link={{ href: "/shop", label: t("All products") }} />
        {/* one even row up to 7 categories, then rows as full as possible */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-[repeat(var(--cols),minmax(0,1fr))]" style={{ "--cols": categories.length <= 7 ? Math.max(4, categories.length) : Math.min(7, Math.ceil(categories.length / 2)) } as React.CSSProperties}>
          {categories.map((c) => (
            <Link key={c.id} href={`/shop/${c.slug}`} className="group flex flex-col items-center rounded-[18px] p-4 pb-5 text-center transition-transform hover:-translate-y-0.5" style={{ background: c.tint }}>
              <div className="grid h-[110px] w-full place-items-center">
                {(c.image || c.products[0]?.image) ? <Image src={c.image || c.products[0].image} alt="" width={160} height={120} className="max-h-[100px] w-auto object-contain transition-transform group-hover:scale-105" /> : <ShoppingBag size={44} strokeWidth={1.4} className="text-orange-deep" />}
              </div>
              <b className="mt-2 text-[13.5px]">{t(c.name)}</b>
              <span className="mt-1 text-[11px] font-semibold text-orange-deep">{t("Shop now")} <span className="inline-block flip-rtl">→</span></span>
            </Link>
          ))}
        </div>
      </section>

      {/* BEST SELLERS */}
      <section id="best" className="container-mz mt-14 scroll-mt-4">
        <SectionHead eyebrow={t("Customer favourites")} title={t("Best sellers")}>
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {[{ slug: "", name: "All" }, ...bestCats].map((b) => (
              <Link
                key={b.slug}
                scroll={false}
                href={b.slug ? `/?best=${b.slug}#best` : "/#best"}
                className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-[12px] font-medium ${
                  b.slug === best ? "border-ink bg-ink text-white" : "border-line-2 bg-white hover:border-ink"
                }`}
              >
                {t(b.name)}
              </Link>
            ))}
          </div>
        </SectionHead>
        {bestSellers.length ? <ProductGrid products={bestSellers} favs={favs} /> : <p className="text-muted">{t("No products here yet.")}</p>}
      </section>

      {/* PACKS */}
      <section className="container-mz mt-14">
        <div className="relative overflow-hidden rounded-[24px] bg-ink px-7 pt-10 text-white sm:px-12">
          <div className="relative">
            <p className="eyebrow !text-volt">{t("Packs & boxes")}</p>
            <h2 className="display mt-3 text-[44px] sm:text-[58px]">{t("Buy more.")}<br />{t("Pay less.")}</h2>
            <p className="mt-4 max-w-[440px] text-[14px] text-white/80">
              {t("Stock up with ready packs and boxes — one box, one lower price.")}
            </p>
            <Link href="/shop/packs-deals" className="btn btn-primary mt-6">{t("Shop packs")}</Link>
          </div>
          <Image src="/img/build-box.png" alt="" width={1594} height={343} className="relative mx-auto mt-8 h-auto w-full max-w-[1100px]" />
        </div>
      </section>

      {/* NEW ARRIVALS */}
      <section className="container-mz mt-14">
        <SectionHead eyebrow={t("Just landed")} title={t("New arrivals")} link={{ href: "/shop?sort=new", label: t("See what's new") }} />
        <ProductGrid products={newArrivals} favs={favs} />
      </section>

      {/* INSTAGRAM + NEWSLETTER */}
      <section className="container-mz mt-14 grid gap-4 lg:grid-cols-[1fr_1.12fr]">
        <div className="relative overflow-hidden rounded-[24px] bg-orange p-8 text-white">
          <Image src="/brand/logo-mark.png" alt="" width={160} height={200} className="absolute -bottom-6 end-6 w-[120px] rotate-[-10deg] opacity-25 mix-blend-luminosity" />
          <p className="eyebrow !text-ink">{t("Instagram")}</p>
          <h2 className="display mt-3 text-[38px] sm:text-[44px]">{t("Follow {handle}", { handle: `@${ig}` })}</h2>
          <p className="mt-3 max-w-[320px] text-[14px] text-white/90">{t("New flavours, drops and giveaways — see them first.")}</p>
          <a href={`https://instagram.com/${ig}`} target="_blank" rel="noopener noreferrer" className="btn btn-dark mt-6">
            <InstagramIcon size={16} /> {t("Open Instagram")}
          </a>
        </div>
        <div className="card p-8">
          <p className="eyebrow">{t("Newsletter")}</p>
          <h2 className="display mt-3 text-[38px] sm:text-[44px]">{t("Deals in your inbox")}</h2>
          <p className="mt-3 text-[14px] text-muted">{t("One short email a week with new products and member-only prices.")}</p>
          <NewsletterForm />
        </div>
      </section>
      </div>
    </div>
  );
}
