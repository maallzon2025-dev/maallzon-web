"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Package, Percent, Settings2, ShoppingBag, Tag, Users, MoreHorizontal } from "lucide-react";
import { ADMIN_NAV } from "@/lib/admin-nav";

const ICONS = { dashboard: LayoutGrid, orders: ShoppingBag, products: Package, categories: Tag, customers: Users, promotions: Percent, settings: Settings2 };

function useActive() {
  const path = usePathname();
  return (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
}

export function AdminNav({ role, newOrders }: { role: string; newOrders: number }) {
  const active = useActive();
  return (
    <nav className="mt-2 space-y-1">
      {ADMIN_NAV.filter((n) => (n.roles as readonly string[]).includes(role)).map((n) => {
        const I = ICONS[n.icon];
        const on = active(n.href);
        return (
          <Link key={n.href} href={n.href} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors ${on ? "bg-orange text-white" : "text-white/85 hover:bg-white/10"}`}>
            <I size={16} /> <span className="flex-1">{n.label}</span>
            {n.icon === "orders" && newOrders > 0 && (
              <span className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[10px] font-bold ${on ? "bg-white/25" : "bg-orange"}`}>{newOrders}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/** Bottom tab bar on phones (design: "Admin on the phone"). */
export function AdminMobileNav({ role, newOrders }: { role: string; newOrders: number }) {
  const active = useActive();
  const items = ADMIN_NAV.filter((n) => (n.roles as readonly string[]).includes(role));
  const main = items.filter((n) => ["dashboard", "orders", "products"].includes(n.icon));
  const more = items.filter((n) => !["dashboard", "orders", "products"].includes(n.icon));
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-white lg:hidden">
      {main.map((n) => {
        const I = ICONS[n.icon];
        return (
          <Link key={n.href} href={n.href} className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${active(n.href) ? "text-orange-deep" : "text-muted"}`}>
            <I size={19} /> {n.label}
            {n.icon === "orders" && newOrders > 0 && <span className="absolute right-[28%] top-1.5 h-2 w-2 rounded-full bg-orange" />}
          </Link>
        );
      })}
      <details className="relative">
        <summary className="flex cursor-pointer list-none flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted"><MoreHorizontal size={19} /> More</summary>
        <div className="absolute bottom-full right-2 mb-2 w-48 rounded-xl border border-line bg-white p-2 shadow-xl">
          {more.map((n) => (
            <Link key={n.href} href={n.href} className="block rounded-lg px-3 py-2 text-[13px] hover:bg-cream">{n.label}</Link>
          ))}
          <Link href="/" className="block rounded-lg px-3 py-2 text-[13px] hover:bg-cream">View store</Link>
        </div>
      </details>
    </nav>
  );
}
