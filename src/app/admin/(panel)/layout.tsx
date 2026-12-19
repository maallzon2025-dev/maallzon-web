import Image from "next/image";
import Link from "next/link";
import { ExternalLink, KeyRound, LogOut } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";
import { getSettings } from "@/lib/store";
import { signOut } from "@/app/actions/auth";
import { AdminDrawer, AdminNav, AdminMobileNav } from "@/components/admin/AdminNav";
import { AdminSearch } from "@/components/admin/AdminSearch";
import { LocaleProvider } from "@/components/LocaleProvider";

export const metadata = { title: { default: "Admin", template: "%s — Maallzon admin" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff(["OWNER", "MANAGER", "COURIER"]);
  const [settings, newOrders, newMessages] = await Promise.all([
    getSettings(), db.order.count({ where: { status: "PLACED", ...(user.role === "COURIER" ? { courierId: user.id } : {}) } }), db.contactMessage.count({ where: { handled: false } }),
  ]);
  const initials = user.role === "OWNER" ? "MZ" : user.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const roleLabel = { OWNER: "Administrator", MANAGER: "Manager", COURIER: "Courier" }[user.role] ?? user.role;

  const sidebar = (
    <>
    <Link href="/admin" className="flex items-center gap-2.5 px-2 py-2">
      <Image src="/brand/logo-mark-dark.png" alt="" width={28} height={34} />
      <span className="leading-none"><span className="display block text-[22px]">Maallzon</span><span className="text-[9px] font-bold tracking-[0.2em] text-orange uppercase">Admin</span></span>
    </Link>
    <p className="mt-5 px-2 text-[10px] font-bold tracking-[0.14em] text-white/50 uppercase">Manage</p>
    <AdminNav role={user.role} newOrders={newOrders} newMessages={newMessages} />
    <div className="mt-6 rounded-xl bg-white/[0.07] p-3.5">
      <b className="block text-[12px]">Store is {settings.isOpen ? "online" : "paused"}</b>
      <span className="mt-1 flex items-center gap-1.5 text-[11px] text-white/70">
        <span className={`h-2 w-2 rounded-full ${settings.isOpen ? "bg-volt" : "bg-red-400"}`} />
        {settings.isOpen ? "Accepting orders" : "Not taking orders"}
      </span>
      <Link href="/" target="_blank" className="mt-2 block text-[11px] font-semibold text-orange">View store →</Link>
    </div>
    <Link href="/admin/password" className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] text-white/80 hover:bg-white/10"><KeyRound size={16} /> Change password</Link>
    <form action={signOut}>
      <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] text-white/80 hover:bg-white/10"><LogOut size={16} /> Sign out</button>
    </form>
    </>
  );

  return (
    <LocaleProvider value={{ lang: "en", cur: "AED", rate: settings.usdRate, symbol: settings.currencySymbol }}>
    <div lang="en" dir="ltr" className="admin-ltr min-h-screen bg-admin-bg lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-ink p-4 text-white lg:flex">
        {sidebar}
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-line bg-ink text-white max-lg:border-ink lg:bg-white/95 lg:text-ink lg:backdrop-blur">
          <div className="flex h-[60px] items-center gap-3 px-4 sm:px-6 lg:h-[64px]">
            <AdminDrawer>{sidebar}</AdminDrawer>
            {/* phones & tablets (design): logo + ADMIN in the dark bar */}
            <Link href="/admin" className="flex items-center gap-2 lg:hidden">
              <Image src="/brand/logo-mark-dark.png" alt="" width={22} height={27} />
              <span className="display text-[20px] tracking-wide">Admin</span>
            </Link>
            <div className="hidden max-w-[420px] flex-1 lg:block"><AdminSearch /></div>
            <div className="ml-auto flex items-center gap-3">
              <Link href="/admin/orders?status=PLACED" className="relative p-2" aria-label={`${newOrders} new orders`}>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
                {newOrders > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-orange" />}
              </Link>
              <div className="max-lg:hidden"><Link href="/" target="_blank" className="btn btn-ghost btn-sm !rounded-lg"><ExternalLink size={14} /> View store</Link></div>
              <span className="grid h-9 w-9 place-items-center max-sm:hidden rounded-full bg-orange text-[12px] font-bold text-white">{initials}</span>
              <span className="hidden leading-tight lg:block"><b className="block text-[13px]">{user.name}</b><span className="text-[11px] text-muted">{roleLabel}</span></span>
            </div>
          </div>
        </header>
        <main className="min-w-0 p-4 pb-24 sm:p-6 lg:pb-10">{children}</main>
      </div>
      <AdminMobileNav role={user.role} newOrders={newOrders} newMessages={newMessages} />
    </div>
    </LocaleProvider>
  );
}
