"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, Search, ShoppingBag, User } from "lucide-react";
import { useT } from "@/components/LocaleProvider";
import { LinkPending } from "./LinkPending";

export function MobileTabBar({ cartCount, accountHref }: { cartCount: number; accountHref: string }) {
  const path = usePathname();
  const tr = useT();
  // the product page has its own bottom bar (quantity + add to cart)
  if (path.startsWith("/product/")) return null;
  const tabs = [
    { href: "/", label: "Home", icon: Home, on: path === "/" },
    { href: "/shop", label: "Shop", icon: LayoutGrid, on: path.startsWith("/shop") || path.startsWith("/product") },
    { href: "/search", label: "Search", icon: Search, on: path.startsWith("/search") },
    { href: "/cart", label: "Cart", icon: ShoppingBag, on: path.startsWith("/cart"), badge: cartCount },
    { href: accountHref, label: "Account", icon: User, on: path.startsWith("/account") || path.startsWith("/signin") },
  ];
  return (
    <nav aria-label={tr("Main")} className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      {tabs.map((t) => (
        <Link key={t.label} href={t.href} className={`relative flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold ${t.on ? "text-orange-deep" : "text-muted"}`}>
          <t.icon size={19} />
          {tr(t.label)}
          <LinkPending />
          {!!t.badge && <span className="absolute end-[24%] top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-orange px-1 text-[9px] text-white">{t.badge}</span>}
        </Link>
      ))}
    </nav>
  );
}
