import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Lock, ShoppingBag, Truck } from "lucide-react";
import { db } from "@/lib/db";
import { cartDetails, readPromo } from "@/lib/cart";
import { computeTotals } from "@/lib/promo";
import { currentUser } from "@/lib/session";
import { favoriteIds, getSettings, visibleProducts } from "@/lib/store";
import { money } from "@/lib/format";
import { Steps } from "@/components/store/Steps";
import { ClearCartButton, LineActions, PromoForm, QtyStepper, QuickAdd } from "@/components/store/CartControls";
import { PhoneBar } from "@/components/store/PhoneChrome";

export const metadata = { title: "Your cart" };

export default async function CartPage() {
  const [cart, settings, user, promo, favs] = await Promise.all([cartDetails(), getSettings(), currentUser(), readPromo(), favoriteIds()]);
  const totals = await computeTotals({
    lines: cart.items.map((i) => ({ unit: i.unit, qty: i.qty, product: { categoryId: i.product.categoryId } })),
    subtotal: cart.subtotal, promoCode: promo, userId: user?.id ?? null, zone: null, freeDeliveryOver: settings.freeDeliveryOver,
  });
  const inCart = cart.items.map((i) => i.product.id);
  const extras = await db.product.findMany({
    where: { AND: [visibleProducts, { id: { notIn: inCart } }, { priceCents: { lt: 300 } }] },
    orderBy: { sold: "desc" }, take: 3,
    select: { id: true, slug: true, name: true, priceCents: true, image: true, tint: true },
  });
  const progress = Math.min(100, Math.round((cart.subtotal / settings.freeDeliveryOver) * 100));
  const sym = settings.currencySymbol;

  if (!cart.items.length) {
    return (
      <div className="container-mz pb-20">
        <PhoneBar title="Cart" back="/shop" />
        <div className="max-md:hidden"><Steps current={1} /></div>
        <div className="card mx-auto mt-6 max-w-[560px] p-10 text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-peach text-orange-deep"><ShoppingBag size={28} /></span>
          <h1 className="display mt-5 text-[40px]">Your cart is empty</h1>
          <p className="mt-2 text-muted">Find something cold and crunchy.</p>
          <Link href="/shop" className="btn btn-primary mt-6">Start shopping <ArrowRight size={16} /></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-mz pb-40 md:pb-16">
      <PhoneBar title={<>Cart <span className="text-muted">({cart.count})</span></>} back="/shop" right={<ClearCartButton />} />
      <div className="max-md:hidden"><Steps current={1} /></div>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div>
          <div className="mb-4 flex items-end justify-between max-md:hidden">
            <h1 className="display text-[44px]">Your cart</h1>
            <p className="text-[12px] text-muted">{cart.count} items</p>
          </div>
          <div className="card mb-3 p-4">
            <p className="flex items-center gap-2 text-[12px] font-semibold">
              <Truck size={15} className="text-orange-deep" />
              {totals.freeDeliveryLeft > 0
                ? <>Free delivery on orders over {money(settings.freeDeliveryOver, sym)} — add {money(totals.freeDeliveryLeft, sym)} more!</>
                : <>You&apos;ve unlocked free delivery!</>}
            </p>
            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#F1E7DE]"><div className="h-full rounded-full bg-orange" style={{ width: `${progress}%` }} /></div>
          </div>
          <div className="space-y-3">
            {cart.items.map((i) => (
              <div key={i.key} className="card flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:flex-nowrap">
                <Link href={`/product/${i.product.slug}`} className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-xl" style={{ background: i.product.tint }}>
                  <Image src={i.product.image} alt="" width={70} height={70} className="h-[58px] w-auto object-contain" />
                </Link>
                {/* phones: details sit beside the picture; stepper and line total wrap to a second row */}
                <div className="min-w-0 basis-[calc(100%-88px)] sm:flex-1 sm:basis-auto">
                  <p className="text-[10px] font-semibold tracking-[0.1em] text-muted uppercase">{i.product.category.name}</p>
                  <Link href={`/product/${i.product.slug}`} className="block text-[14px] font-semibold">{i.product.name}{i.variant && i.variant.name !== "Single can" ? ` · ${i.variant.name}` : ""}</Link>
                  <p className="text-[11px] text-muted">{money(i.unit, sym)} each</p>
                  <LineActions k={i.key} productId={i.product.id} isFav={favs.includes(i.product.id)} />
                </div>
                <QtyStepper k={i.key} qty={i.qty} max={Math.min(i.stock, 99)} />
                <p className="price ml-auto whitespace-nowrap text-right text-[22px] sm:ml-0 sm:w-24">{money(i.total, sym)}</p>
              </div>
            ))}
          </div>
          <Link href="/shop" className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-orange-deep"><ArrowLeft size={14} /> Continue shopping</Link>

          {extras.length > 0 && (
            <section className="mt-10">
              <h2 className="display mb-4 text-[28px]">Goes well with</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {extras.map((e) => (
                  <div key={e.id} className="card flex items-center gap-3 p-3">
                    <Link href={`/product/${e.slug}`} className="grid h-14 w-14 shrink-0 place-items-center rounded-lg" style={{ background: e.tint }}>
                      <Image src={e.image} alt="" width={50} height={50} className="h-11 w-auto object-contain" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[12px] font-semibold leading-tight">{e.name}</p>
                      <p className="mt-0.5 text-[12px] font-bold">{money(e.priceCents, sym)}</p>
                    </div>
                    <QuickAdd id={e.id} />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="card h-fit p-6 lg:sticky lg:top-4">
          <h2 className="display text-[28px]">Order summary</h2>
          <dl className="mt-4 space-y-2.5 border-b border-line pb-4 text-[13px]">
            <div className="flex justify-between"><dt className="text-muted">Subtotal ({cart.count} items)</dt><dd className="font-semibold">{money(totals.subtotal, sym)}</dd></div>
            {totals.discount > 0 && <div className="flex justify-between text-success"><dt>{totals.promoLabel}</dt><dd className="font-semibold">−{money(totals.discount, sym)}</dd></div>}
            {totals.promoLabel && totals.discount === 0 && <div className="flex justify-between text-success"><dt>{totals.promoLabel}</dt><dd /></div>}
            <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd className="text-muted">Calculated at checkout</dd></div>
          </dl>
          <div className="flex items-center justify-between py-4 max-md:hidden">
            <span className="font-bold">Total</span>
            <span className="price text-[36px]">{money(totals.subtotal - totals.discount, sym)}</span>
          </div>
          <PromoForm current={totals.promoCode ?? promo} error={totals.promoError} />
          <div className="max-md:hidden"><Link href="/checkout" className="btn btn-primary mt-5 h-12 w-full text-[15px]">Go to checkout <ArrowRight size={16} /></Link></div>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted max-md:hidden"><Lock size={12} /> Secure checkout · Card or cash on delivery</p>
        </aside>

        {/* phones (design): total + checkout fixed above the tab bar */}
        <div className="fixed inset-x-0 bottom-[calc(59px+env(safe-area-inset-bottom))] z-30 flex items-center gap-4 border-t border-line bg-white px-4 py-3 md:hidden">
          <div className="leading-none">
            <p className="text-[11px] text-muted">Total</p>
            <p className="price mt-1 text-[26px]">{money(totals.subtotal - totals.discount, sym)}</p>
          </div>
          <Link href="/checkout" className="btn btn-primary h-12 flex-1 text-[15px]">Checkout</Link>
        </div>
      </div>
    </div>
  );
}
