"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { LayoutGrid, Mail, Package, Percent, Settings2, ShoppingBag, Tag, Users, MoreHorizontal, Menu, X } from "lucide-react";
import { ADMIN_NAV } from "@/lib/admin-nav";

const ICONS = { dashboard: LayoutGrid, orders: ShoppingBag, products: Package, categories: Tag, customers: Users, messages: Mail, promotions: Percent, settings: Settings2 };

function useActive() {
  const path = usePathname();
  return (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
}

export function AdminNav({ role, newOrders, newMessages }: { role: string; newOrders: number; newMessages: number }) {
  const active = useActive();
  const badge = (icon: string) => (icon === "orders" ? newOrders : icon === "messages" ? newMessages : 0);
  return (
    <nav className="mt-2 space-y-1">
      {ADMIN_NAV.filter((n) => (n.roles as readonly string[]).includes(role)).map((n) => {
        const I = ICONS[n.icon];
        const on = active(n.href);
        return (
          <Link key={n.href} href={n.href} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors ${on ? "bg-orange text-white" : "text-white/85 hover:bg-white/10"}`}>
            <I size={16} /> <span className="flex-1">{n.label}</span>
            {badge(n.icon) > 0 && (
              <span className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[10px] font-bold ${on ? "bg-white/25" : "bg-orange"}`}>{badge(n.icon)}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/** Bottom tab bar on phones (design: "Admin on the phone"). */
export function AdminMobileNav({ role, newOrders, newMessages }: { role: string; newOrders: number; newMessages: number }) {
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
        <summary className="flex cursor-pointer list-none flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted"><MoreHorizontal size={19} /> More{role !== "COURIER" && newMessages > 0 && <span className="absolute right-[28%] top-1.5 h-2 w-2 rounded-full bg-orange" />}</summary>
        <div className="absolute bottom-full right-2 mb-2 w-48 rounded-xl border border-line bg-white p-2 shadow-xl">
          {more.map((n) => (
            <Link key={n.href} href={n.href} className="block rounded-lg px-3 py-2 text-[13px] hover:bg-cream">{n.label}{n.icon === "messages" && newMessages > 0 ? ` (${newMessages})` : ""}</Link>
          ))}
          <Link href="/" className="block rounded-lg px-3 py-2 text-[13px] hover:bg-cream">View store</Link>
        </div>
      </details>
    </nav>
  );
}

/** Phones & tablets: the hamburger in the dark top bar opens the sidebar as a drawer. */
export function AdminDrawer({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="-ml-1 p-1.5 lg:hidden"><Menu size={22} /></button>
      {/* rendered into <body> so it sits above the sticky header and the bottom tab bar */}
      {open && createPortal(
        <div lang="en" dir="ltr" className="admin-ltr fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/50" />
          {/* any link or button inside closes the drawer */}
          <div
            onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }}
            className="absolute inset-y-0 left-0 flex w-[78%] max-w-[300px] flex-col overflow-y-auto bg-ink p-4 text-white"
          >
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/10"><X size={18} /></button>
            {children}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
