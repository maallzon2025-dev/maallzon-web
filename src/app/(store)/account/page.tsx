import Link from "next/link";
import { redirect } from "next/navigation";
import { CreditCard, Heart, Home as HomeIcon, LogOut, MapPin, Package, UserRound } from "lucide-react";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { getSettings } from "@/lib/store";
import { money, orderNo, shortDate, STATUS_LABEL, STATUS_TAG } from "@/lib/format";
import { signOut } from "@/app/actions/auth";
import { OrderProgress } from "@/components/OrderProgress";
import { AddressForm, DeleteAddress, PasswordForm, ProfileForm, ReorderButton } from "@/components/store/AccountForms";

export const metadata = { title: "My account" };

const TABS = [
  ["overview", "Overview", HomeIcon],
  ["orders", "My orders", Package],
  ["addresses", "Addresses", MapPin],
  ["payment", "Payment methods", CreditCard],
  ["favorites", "Favorites", Heart],
  ["profile", "Profile & password", UserRound],
] as const;

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/signin?next=/account");
  const { tab = "overview" } = await searchParams;
  const [orders, favCount, addresses, settings] = await Promise.all([
    db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { _count: { select: { items: true } }, items: { select: { qty: true } }, events: true } }),
    db.favorite.count({ where: { userId: user.id } }),
    db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }] }),
    getSettings(),
  ]);
  const sym = settings.currencySymbol;
  const active = orders.find((o) => !["DELIVERED", "CANCELLED"].includes(o.status));
  const initials = user.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const itemCount = (o: (typeof orders)[number]) => o.items.reduce((s, i) => s + i.qty, 0);

  const ordersTable = (list: typeof orders) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-[13px]">
        <thead><tr className="border-b border-line text-left text-[11px] text-muted"><th className="py-2 font-medium">Order</th><th className="font-medium">Date</th><th className="text-right font-medium">Items</th><th className="text-right font-medium">Total</th><th className="pl-6 font-medium">Status</th><th className="text-right font-medium">Action</th></tr></thead>
        <tbody>
          {list.map((o) => (
            <tr key={o.id} className="border-b border-line last:border-0">
              <td className="py-3.5 font-semibold">{orderNo(o.number)}</td>
              <td>{shortDate(o.createdAt)}</td>
              <td className="text-right">{itemCount(o)}</td>
              <td className="text-right font-semibold">{money(o.totalCents, sym)}</td>
              <td className="pl-6"><span className={`tag ${STATUS_TAG[o.status]}`}>{STATUS_LABEL[o.status]}</span></td>
              <td className="text-right">
                {o.status === "DELIVERED" ? <ReorderButton id={o.id} /> : <Link href={`/order/${o.number}`} className="font-semibold text-orange-deep">View</Link>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!list.length && <p className="py-6 text-center text-muted">No orders yet. <Link href="/shop" className="font-semibold text-orange-deep">Start shopping →</Link></p>}
    </div>
  );

  return (
    <div className="container-mz grid grid-cols-[minmax(0,1fr)] gap-6 py-8 pb-16 lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="card h-fit p-4">
        <div className="flex items-center gap-3 border-b border-line px-2 pb-4">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-orange text-[14px] font-bold text-white">{initials}</span>
          <span className="min-w-0"><b className="block truncate text-[14px]">{user.name}</b><span className="block truncate text-[11px] text-muted">{user.email}</span></span>
        </div>
        <nav className="mt-3 space-y-1">
          {TABS.map(([key, label, Icon]) => (
            <Link key={key} href={key === "favorites" ? "/favorites" : `/account?tab=${key}`} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium ${tab === key ? "bg-ink text-white" : "hover:bg-cream"}`}>
              <Icon size={16} /> {label}
            </Link>
          ))}
          <form action={signOut}>
            <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-danger hover:bg-danger-soft"><LogOut size={16} /> Sign out</button>
          </form>
        </nav>
      </aside>

      <div>
        {tab === "overview" && (
          <>
            <h1 className="display text-[48px]">Hi, {user.name.split(" ")[0]}</h1>
            <p className="text-[13px] text-muted">Here&apos;s what&apos;s happening with your orders.</p>
            {user.role !== "CUSTOMER" && (
              <Link href="/admin" className="mt-4 flex items-center justify-between gap-3 rounded-[18px] bg-peach p-4 text-[13px]">
                <span><b className="block text-[14px]">You&apos;re signed in as {user.role.toLowerCase()}</b><span className="text-muted">Manage orders, products and settings.</span></span>
                <span className="btn btn-primary btn-sm !rounded-lg">Open admin panel →</span>
              </Link>
            )}
            <div className="mt-5 grid grid-cols-3 gap-3">
              {[["Orders placed", orders.length], ["Favorites", favCount], ["Saved addresses", addresses.length]].map(([l, v]) => (
                <div key={l} className="card p-5"><p className="text-[12px] text-muted">{l}</p><p className="price mt-1 text-[36px]">{v}</p></div>
              ))}
            </div>
            {active && (
              <div className="mt-4 rounded-[18px] bg-ink p-5 text-white">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="eyebrow !text-orange">Active order</p>
                    <p className="mt-1 text-[17px] font-bold">{orderNo(active.number)} · {itemCount(active)} items · {money(active.totalCents, sym)}</p>
                  </div>
                  <Link href={`/order/${active.number}`} className="btn bg-white text-ink btn-sm">Order details</Link>
                </div>
                <div className="mt-4 [&_.text-muted]:text-white/50 [&_.text-ink]:text-white"><OrderProgress status={active.status} events={active.events} compact /></div>
              </div>
            )}
            <section className="card mt-4 p-5 sm:p-6">
              <div className="mb-2 flex items-center justify-between"><h2 className="text-[16px] font-bold">Recent orders</h2><Link href="/account?tab=orders" className="text-[12px] font-semibold text-orange-deep">View all</Link></div>
              {ordersTable(orders.slice(0, 4))}
            </section>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <section className="card p-5">
                <div className="flex justify-between"><p className="eyebrow !text-muted">Default address</p><Link href="/account?tab=addresses" className="text-[12px] font-semibold text-orange-deep">Edit</Link></div>
                {addresses[0] ? (
                  <><b className="mt-2 block text-[14px]">{addresses[0].label}</b><p className="text-[13px] text-muted">{addresses[0].street}{addresses[0].apartment ? `, ${addresses[0].apartment}` : ""}<br />{addresses[0].city}</p></>
                ) : <p className="mt-2 text-[13px] text-muted">No address saved yet.</p>}
              </section>
              <section className="card p-5">
                <div className="flex justify-between"><p className="eyebrow !text-muted">Payment</p><Link href="/account?tab=payment" className="text-[12px] font-semibold text-orange-deep">Manage</Link></div>
                <b className="mt-2 block text-[14px]">Cash on delivery</b>
                <p className="text-[13px] text-muted">Preferred method.<br />Card on delivery is also available.</p>
              </section>
            </div>
          </>
        )}

        {tab === "orders" && (
          <section className="card p-5 sm:p-6">
            <h1 className="display mb-3 text-[36px]">My orders</h1>
            {ordersTable(orders)}
          </section>
        )}

        {tab === "addresses" && (
          <section>
            <h1 className="display mb-4 text-[36px]">Addresses</h1>
            <div className="grid gap-3 md:grid-cols-2">
              {addresses.map((a) => (
                <div key={a.id} className="card p-5">
                  <div className="flex items-center justify-between"><b>{a.label}</b>{a.isDefault && <span className="tag tag-peach">Default</span>}</div>
                  <p className="mt-1 text-[13px] text-muted">{a.street}{a.apartment ? `, ${a.apartment}` : ""}<br />{a.city}</p>
                  <details className="mt-3"><summary className="cursor-pointer text-[12px] font-semibold text-orange-deep">Edit</summary><AddressForm a={a} /></details>
                  <DeleteAddress id={a.id} />
                </div>
              ))}
            </div>
            <div className="card mt-4 p-5"><h2 className="font-bold">Add an address</h2><AddressForm /></div>
          </section>
        )}

        {tab === "payment" && (
          <section className="card p-6">
            <h1 className="display mb-3 text-[36px]">Payment methods</h1>
            <ul className="space-y-3 text-[14px]">
              <li className="flex items-center justify-between rounded-xl border border-line p-4"><span><b>Cash on delivery</b><br /><span className="text-[12px] text-muted">Pay the courier</span></span>{settings.codEnabled ? <span className="tag tag-success">Available</span> : <span className="tag tag-gray">Off</span>}</li>
              <li className="flex items-center justify-between rounded-xl border border-line p-4"><span><b>Card on delivery</b><br /><span className="text-[12px] text-muted">Courier brings a terminal</span></span>{settings.cardOnDelivery ? <span className="tag tag-success">Available</span> : <span className="tag tag-gray">Off</span>}</li>
              <li className="flex items-center justify-between rounded-xl border border-dashed border-line-2 p-4"><span><b>Saved cards</b><br /><span className="text-[12px] text-muted">Online card payments are coming soon.</span></span><span className="tag tag-gray">Soon</span></li>
            </ul>
          </section>
        )}

        {tab === "profile" && (
          <div className="grid gap-4 md:grid-cols-2">
            <section className="card p-6"><h1 className="mb-4 text-[18px] font-bold">Profile</h1><ProfileForm name={user.name} phone={user.phone ?? ""} email={user.email} alerts={user.priceDropAlerts} /></section>
            <section className="card p-6"><h2 className="mb-4 text-[18px] font-bold">Change password</h2><PasswordForm /></section>
          </div>
        )}
      </div>
    </div>
  );
}
