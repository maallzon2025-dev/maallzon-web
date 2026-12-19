import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Lock, ShoppingBag, Truck } from "lucide-react";
import { db } from "@/lib/db";
import { cartDetails, readPromo } from "@/lib/cart";
import { computeTotals } from "@/lib/promo";
import { currentUser } from "@/lib/session";
import { favoriteIds, getDelivery, visibleProducts } from "@/lib/store";
import { getMoney, getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n";
import { Steps } from "@/components/store/Steps";
import { ClearCartButton, LineActions, PromoForm, QtyStepper, QuickAdd, RemoveGone } from "@/components/store/CartControls";
import { PhoneBar } from "@/components/store/PhoneChrome";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Your cart") };
}

/** Promo labels come from computeTotals in English: "Promo CODE (−10%)", "Promo CODE (free delivery)", "Promo CODE". */
function promoText(t: T, label: string) {
  const m = label.match(/^Promo (\S+)(?: \((?:−(\d+)%|(free delivery))\))?$/);
  if (!m) return label;
  if (m[2]) return t("Promo {code} (−{n}%)", { code: m[1], n: m[2] });
  if (m[3]) return t("Promo {code} (free delivery)", { code: m[1] });
  return t("Promo {code}", { code: m[1] });
}

export default async function CartPage({ searchParams }: { searchParams: Promise<{ reorder?: string }> }) {
  const { reorder } = await searchParams;
  const [cart, delivery, user, promo, favs, t, fmt] = await Promise.all([cartDetails(), getDelivery(), currentUser(), readPromo(), favoriteIds(), getT(), getMoney()]);
  const totals = await computeTotals({
    lines: cart.items.map((i) => ({ unit: i.unit, qty: i.qty, product: { categoryId: i.product.categoryId } })),
    subtotal: cart.subtotal, promoCode: promo, customer: { userId: user?.id ?? null, email: user?.email, phone: user?.phone }, delivery,
  });
  const inCart = cart.items.map((i) => i.product.id);
  const extras = await db.product.findMany({
    where: { AND: [visibleProducts, { id: { notIn: inCart } }, { priceCents: { lt: 300 } }, { stock: { gt: 0 } }] },
    orderBy: { sold: "desc" }, take: 3,
    select: { id: true, slug: true, name: true, priceCents: true, image: true, tint: true },
  });
  const freeOver = delivery.freeOverCents;
  const freeLeft = totals.freeDeliveryLeft;
  const progress = freeOver ? Math.min(100, Math.round((cart.subtotal / freeOver) * 100)) : 0;
  const short = cart.items.filter((i) => i.qty < i.requested && i.stock < 99);
  const notices = (reorder === "partial" || cart.gone.length > 0 || short.length > 0) && (
    <div role="status" className="mb-3 space-y-1 rounded-xl bg-danger-soft p-4 text-[13px] text-danger">
      {reorder === "partial" && <p>{t("Some items from your past order are not available now, so we left them out.")}</p>}
      {cart.gone.map((g) => (
        <p key={g.key} className="flex flex-wrap items-center justify-between gap-2"><span>{t("{name} is no longer available.", { name: g.name })}</span><RemoveGone k={g.key} /></p>
      ))}
      {short.map((i) => <p key={i.key}>{t("Only {n} left of {name}.", { n: i.stock, name: i.product.name })}</p>)}
    </div>
  );

  if (!cart.items.length) {
    return (
      <div className="container-mz pb-20">
        <PhoneBar title={t("Cart")} back="/shop" />
        <div className="max-md:hidden"><Steps current={1} /></div>
        {notices && <div className="mx-auto mt-6 max-w-[560px]">{notices}</div>}
        <div className="card mx-auto mt-6 max-w-[560px] p-10 text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-peach text-orange-deep"><ShoppingBag size={28} /></span>
          <h1 className="display mt-5 text-[40px]">{t("Your cart is empty")}</h1>
          <p className="mt-2 text-muted">{t("Find something cold and crunchy.")}</p>
          <Link href="/shop" className="btn btn-primary mt-6">{t("Start shopping")} <ArrowRight size={16} className="flip-rtl" /></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-mz pb-40 md:pb-16">
      <PhoneBar title={<>{t("Cart")} <span className="text-muted">({cart.count})</span></>} back="/shop" right={<ClearCartButton />} />
      <div className="max-md:hidden"><Steps current={1} /></div>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div>
          <div className="mb-4 flex items-end justify-between max-md:hidden">
            <h1 className="display text-[44px]">{t("Your cart")}</h1>
            <p className="text-[12px] text-muted">{cart.count === 1 ? t("1 item") : t("{n} items", { n: cart.count })}</p>
          </div>
          {notices}
          {freeOver != null && freeLeft != null && <div className="card mb-3 p-4">
            <p className="flex items-center gap-2 text-[12px] font-semibold">
              <Truck size={15} className="text-orange-deep" />
              {freeLeft > 0
                ? t("Free delivery on orders over {amount} — add {left} more!", { amount: fmt(freeOver), left: fmt(freeLeft) })
                : t("You've unlocked free delivery!")}
            </p>
            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#F1E7DE]"><div className="h-full rounded-full bg-orange" style={{ width: `${progress}%` }} /></div>
          </div>}
          <div className="space-y-3">
            {cart.items.map((i) => (
              <div key={i.key} className="card flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:flex-nowrap">
                <Link href={`/product/${i.product.slug}`} aria-hidden tabIndex={-1} className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-xl border border-line bg-white">
                  <Image src={i.product.image} alt="" width={70} height={70} className="h-[58px] w-auto object-contain" />
                </Link>
                {/* phones: details sit beside the picture; stepper and line total wrap to a second row */}
                <div className="min-w-0 basis-[calc(100%-88px)] sm:flex-1 sm:basis-auto">
                  <p className="text-[10px] font-semibold tracking-[0.1em] text-muted uppercase">{t(i.product.category.name)}</p>
                  <Link href={`/product/${i.product.slug}`} className="block text-[14px] font-semibold">{i.product.name}{i.variant ? ` · ${t(i.variant.name)}` : ""}</Link>
                  <p className="text-[11px] text-muted">{t("{price} each", { price: fmt(i.unit) })}</p>
                  <LineActions k={i.key} productId={i.product.id} isFav={favs.includes(i.product.id)} />
                </div>
                <QtyStepper k={i.key} qty={i.qty} max={Math.min(i.stock, 99)} />
                <p className="price ms-auto whitespace-nowrap text-end text-[22px] sm:ms-0 sm:w-24">{fmt(i.total)}</p>
              </div>
            ))}
          </div>
          <Link href="/shop" className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-orange-deep"><ArrowLeft size={14} className="flip-rtl" /> {t("Continue shopping")}</Link>

          {extras.length > 0 && (
            <section className="mt-10">
              <h2 className="display mb-4 text-[28px]">{t("Goes well with")}</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {extras.map((e) => (
                  <div key={e.id} className="card flex items-center gap-3 p-3">
                    <Link href={`/product/${e.slug}`} aria-label={e.name} className="grid h-14 w-14 shrink-0 place-items-center rounded-lg border border-line bg-white">
                      <Image src={e.image} alt="" width={50} height={50} className="h-11 w-auto object-contain" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[12px] font-semibold leading-tight">{e.name}</p>
                      <p className="mt-0.5 text-[12px] font-bold">{fmt(e.priceCents)}</p>
                    </div>
                    <QuickAdd id={e.id} />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="card h-fit p-6 lg:sticky lg:top-4">
          <h2 className="display text-[28px]">{t("Order summary")}</h2>
          <dl className="mt-4 space-y-2.5 border-b border-line pb-4 text-[13px]">
            <div className="flex justify-between"><dt className="text-muted">{cart.count === 1 ? t("Subtotal (1 item)") : t("Subtotal ({n} items)", { n: cart.count })}</dt><dd className="font-semibold">{fmt(totals.subtotal)}</dd></div>
            {totals.discount > 0 && <div className="flex justify-between text-success"><dt>{totals.promoLabel && promoText(t, totals.promoLabel)}</dt><dd className="font-semibold">−{fmt(totals.discount)}</dd></div>}
            {totals.promoLabel && totals.discount === 0 && <div className="flex justify-between text-success"><dt>{promoText(t, totals.promoLabel)}</dt><dd /></div>}
            <div className="flex justify-between"><dt className="text-muted">{t("Delivery")}</dt><dd className="font-semibold">{totals.delivery ? fmt(totals.delivery) : t("Free")}</dd></div>
          </dl>
          <div className="flex items-center justify-between py-4 max-md:hidden">
            <span className="font-bold">{t("Total")}</span>
            <span className="price text-[36px]">{fmt(totals.total)}</span>
          </div>
          <PromoForm key={promo ?? ""} current={totals.promoCode ?? promo} error={totals.promoError} minCents={totals.promoMinCents} />
          {totals.promoCode && totals.promoDescription && <p className="mt-1.5 text-[12px] text-muted" dir="auto">{totals.promoDescription}</p>}
          {totals.promoCode && totals.promoCheckedLater && <p className="mt-1.5 text-[11px] text-muted">{t("We check this code against your phone number when you place the order.")}</p>}
          <div className="max-md:hidden"><Link href="/checkout" className="btn btn-primary mt-5 h-12 w-full text-[15px]">{t("Go to checkout")} <ArrowRight size={16} className="flip-rtl" /></Link></div>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted max-md:hidden"><Lock size={12} /> {t("Secure checkout · Card or cash on delivery")}</p>
        </aside>

        {/* phones (design): total + checkout fixed above the tab bar */}
        <div className="fixed inset-x-0 bottom-[calc(59px+env(safe-area-inset-bottom))] z-30 flex items-center gap-4 border-t border-line bg-white px-4 py-3 md:hidden">
          <div className="leading-none">
            <p className="text-[11px] text-muted">{t("Total")}</p>
            <p className="price mt-1 text-[26px]">{fmt(totals.total)}</p>
          </div>
          <Link href="/checkout" className="btn btn-primary h-12 flex-1 text-[15px]">{t("Checkout")}</Link>
        </div>
      </div>
    </div>
  );
}
