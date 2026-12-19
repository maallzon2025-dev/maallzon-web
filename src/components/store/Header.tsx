import Link from "next/link";
import { Suspense } from "react";
import { Heart, ShoppingBag, Truck, UserRound, Tag } from "lucide-react";
import { Logo } from "@/components/Logo";
import { cartDetails } from "@/lib/cart";
import { currentUser } from "@/lib/session";
import { favoriteIds, getDelivery, getSettings, menuCategories } from "@/lib/store";
import { getMoney, getT } from "@/lib/i18n/server";
import { NavLinks } from "./NavLinks";
import { SearchBox } from "./SearchBox";
import { MobileMenu } from "./MobileMenu";
import { HeaderGate } from "./PhoneChrome";
import { LocaleSwitch } from "./LocaleSwitch";

export async function Header() {
  const [cart, user, favs, settings, cats, t, fmt, delivery] = await Promise.all([
    cartDetails(), currentUser(), favoriteIds(), getSettings(), menuCategories(), getT(), getMoney(), getDelivery(),
  ]);
  const menu = cats.filter((c) => c.showInMenu).map((c) => ({ href: `/shop/${c.slug}`, label: t(c.name) }));
  const firstName = user?.name.split(" ")[0];

  return (
    <HeaderGate>
    <header className="bg-white">
      {/* top bar */}
      <div className="bg-ink text-white text-[12px]">
        <div className="container-mz flex h-9 items-center justify-between gap-4">
          <p className="flex items-center gap-2 truncate">
            <Truck size={14} className="text-orange shrink-0" />
            {!delivery.feeCents ? t("Free delivery") : delivery.freeOverCents != null ? t("Free delivery on orders over {amount}", { amount: fmt(delivery.freeOverCents) }) : t("Delivery {amount}", { amount: fmt(delivery.feeCents) })}
          </p>
          <nav className="hidden sm:flex items-center gap-6 text-white/85">
            <Link href="/track" className="hover:text-white">{t("Track order")}</Link>
            <Link href="/about#contact" className="hover:text-white">{t("Help & contact")}</Link>
            <LocaleSwitch tone="dark" />
          </nav>
        </div>
      </div>

      {/* main row */}
      <div className="border-b border-line">
        <div className="container-mz flex h-[60px] items-center gap-4 md:h-[72px] lg:gap-8">
          <Logo />
          <div className="hidden min-w-0 flex-1 max-w-[700px] md:block">
            <Suspense><SearchBox /></Suspense>
          </div>
          <div className="ms-auto flex items-center gap-2 sm:gap-4 lg:gap-5">
            <Link href="/favorites" className="relative hidden p-1.5 md:block" aria-label={t("Favorites")}>
              <Heart size={21} strokeWidth={2} />
              {favs.length > 0 && (
                <span className="absolute -top-0.5 -end-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-orange px-1 text-[10px] font-bold text-white">
                  {favs.length}
                </span>
              )}
            </Link>
            <Link href={user ? "/account" : "/signin"} className="hidden sm:flex items-center gap-2">
              {user ? (
                <span className="grid h-9 w-9 place-items-center rounded-full bg-orange text-[12px] font-bold text-white">
                  {user.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
                </span>
              ) : (
                <UserRound size={22} strokeWidth={2} />
              )}
              <span className="hidden leading-tight lg:block">
                <span className="block text-[11px] text-muted">{user ? t("Hi, {name}", { name: firstName ?? "" }) : t("Hello, guest")}</span>
                <span className="block text-[13px] font-semibold">{user ? t("My account") : t("Sign in")}</span>
              </span>
            </Link>
            {user && user.role !== "CUSTOMER" && (
              <Link href="/admin" className="hidden whitespace-nowrap rounded-full border-[1.5px] border-orange px-3.5 py-2 text-[12px] font-bold text-orange-deep lg:inline-flex">
                {t("Admin panel")}
              </Link>
            )}
            <Link href="/cart" className="relative flex shrink-0 items-center gap-2 rounded-full p-2 text-ink md:bg-ink md:px-4 md:py-2.5 md:text-white" aria-label={t("Cart")}>
              <span className="relative">
                <ShoppingBag size={21} className="md:size-[19px]" />
                {cart.count > 0 && (
                  <span className="absolute -top-2 -end-2 grid h-[16px] min-w-[16px] place-items-center rounded-full bg-orange px-1 text-[9px] font-bold">
                    {cart.count}
                  </span>
                )}
              </span>
              <span className="hidden whitespace-nowrap text-[14px] font-bold md:inline">{fmt(cart.subtotal)}</span>
            </Link>
            <MobileMenu
              categories={cats.filter((c) => c.showInMenu).map((c) => ({ slug: c.slug, name: c.name, image: c.image || c.products[0]?.image || null, tint: c.tint }))}
              userName={firstName ?? null}
              instagram={settings.instagram}
            />
          </div>
        </div>
        <div className="md:hidden container-mz pb-3">
          <Suspense><SearchBox compact /></Suspense>
        </div>
      </div>

      {/* category nav */}
      <div className="hidden md:block border-b border-line">
        <div className="container-mz flex h-12 items-center justify-between gap-6 lg:max-xl:gap-2">
          <NavLinks links={[{ href: "/", label: t("Home") }, { href: "/shop", label: t("All products") }, ...menu]} />
          <Link href="/shop?deals=1" className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold text-orange-deep">
            <Tag size={14} /> {t("Deals of the week")}
          </Link>
        </div>
      </div>
    </header>
    </HeaderGate>
  );
}
