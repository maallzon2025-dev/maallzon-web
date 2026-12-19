import Link from "next/link";
import { redirect } from "next/navigation";
import { CreditCard, Heart, Home as HomeIcon, LogOut, MapPin, Package, UserRound } from "lucide-react";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { getSettings } from "@/lib/store";
import { getLocale, getMoney, getT } from "@/lib/i18n/server";
import { orderNo, shortDate, STATUS_LABEL, STATUS_TAG } from "@/lib/format";
import { signOut } from "@/app/actions/auth";
import { OrderProgress } from "@/components/OrderProgress";
import { AddressForm, DeleteAddress, PasswordForm, ProfileForm, ReorderButton } from "@/components/store/AccountForms";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("My account") };
}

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
  const [orders, favCount, addresses, settings, t, fmt, { lang }] = await Promise.all([
    db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { _count: { select: { items: true } }, items: { select: { qty: true } }, events: true } }),
    db.favorite.count({ where: { userId: user.id } }),
    db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }] }),
    getSettings(),
    getT(),
    getMoney(),
    getLocale(),
  ]);
  const active = orders.find((o) => !["DELIVERED", "CANCELLED"].includes(o.status));
  const initials = user.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const itemCount = (o: (typeof orders)[number]) => o.items.reduce((s, i) => s + i.qty, 0);

  const ordersTable = (list: typeof orders) => (
    <div>
      <table className="stack w-full text-[13px]">
        <thead><tr className="border-b border-line text-start text-[11px] text-muted"><th className="py-2 text-start font-medium">{t("Order")}</th><th className="text-start font-medium">{t("Date")}</th><th className="text-end font-medium">{t("Items")}</th><th className="text-end font-medium">{t("Total")}</th><th className="ps-6 text-start font-medium">{t("Status")}</th><th className="text-end font-medium">{t("Action")}</th></tr></thead>
        <tbody>
          {list.map((o) => (
            <tr key={o.id} className="border-b border-line last:border-0">
              <td className="py-3.5 font-semibold">{orderNo(o.number)}</td>
              <td className="max-sm:text-muted">{shortDate(o.createdAt, lang)}</td>
              <td className="text-end max-sm:text-muted"><span className="max-sm:hidden">{itemCount(o)}</span><span className="sm:hidden">{itemCount(o) === 1 ? t("1 item") : t("{n} items", { n: itemCount(o) })}</span></td>
              <td className="text-end font-semibold max-sm:ms-auto">{fmt(o.totalCents)}</td>
              <td className="ps-6"><span className={`tag ${STATUS_TAG[o.status]}`}>{t(STATUS_LABEL[o.status] ?? o.status)}</span></td>
              <td className="text-end max-sm:ms-auto">
                {o.status === "DELIVERED" ? <ReorderButton id={o.id} /> : <Link href={`/order/${o.number}`} className="font-semibold text-orange-deep">{t("View")}</Link>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!list.length && <p className="py-6 text-center text-muted">{t("No orders yet.")} <Link href="/shop" className="font-semibold text-orange-deep">{t("Start shopping")} <span className="inline-block flip-rtl">→</span></Link></p>}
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
              <Icon size={16} /> {t(label)}
            </Link>
          ))}
          <form action={signOut}>
            <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-danger hover:bg-danger-soft"><LogOut size={16} className="flip-rtl" /> {t("Sign out")}</button>
          </form>
        </nav>
      </aside>

      <div>
        {tab === "overview" && (
          <>
            <h1 className="display text-[48px]">{t("Hi, {name}", { name: user.name.split(" ")[0] })}</h1>
            <p className="text-[13px] text-muted">{t("Here's what's happening with your orders.")}</p>
            {user.role !== "CUSTOMER" && (
              <Link href="/admin" className="mt-4 flex items-center justify-between gap-3 rounded-[18px] bg-peach p-4 text-[13px]">
                <span><b className="block text-[14px]">{t("You're signed in as {role}", { role: t(user.role.toLowerCase()) })}</b><span className="text-muted">{t("Manage orders, products and settings.")}</span></span>
                <span className="btn btn-primary btn-sm !rounded-lg">{t("Open admin panel")} <span className="inline-block flip-rtl">→</span></span>
              </Link>
            )}
            <div className="mt-5 grid grid-cols-3 gap-3">
              {[["Orders placed", orders.length], ["Favorites", favCount], ["Saved addresses", addresses.length]].map(([l, v]) => (
                <div key={l} className="card p-5"><p className="text-[12px] text-muted">{t(l as string)}</p><p className="price mt-1 text-[36px]">{v}</p></div>
              ))}
            </div>
            {active && (
              <div className="mt-4 rounded-[18px] bg-ink p-5 text-white">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="eyebrow !text-orange">{t("Active order")}</p>
                    <p className="mt-1 text-[17px] font-bold">{orderNo(active.number)} · {itemCount(active) === 1 ? t("1 item") : t("{n} items", { n: itemCount(active) })} · {fmt(active.totalCents)}</p>
                  </div>
                  <Link href={`/order/${active.number}`} className="btn bg-white text-ink btn-sm">{t("Order details")}</Link>
                </div>
                <div className="mt-4 [&_.text-muted]:text-white/50 [&_.text-ink]:text-white"><OrderProgress t={t} status={active.status} events={active.events} compact /></div>
              </div>
            )}
            <section className="card mt-4 p-5 sm:p-6">
              <div className="mb-2 flex items-center justify-between"><h2 className="text-[16px] font-bold">{t("Recent orders")}</h2><Link href="/account?tab=orders" className="text-[12px] font-semibold text-orange-deep">{t("View all")}</Link></div>
              {ordersTable(orders.slice(0, 4))}
            </section>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <section className="card p-5">
                <div className="flex justify-between"><p className="eyebrow !text-muted">{t("Default address")}</p><Link href="/account?tab=addresses" className="text-[12px] font-semibold text-orange-deep">{t("Edit")}</Link></div>
                {addresses[0] ? (
                  <><b className="mt-2 block text-[14px]">{addresses[0].label === "Home" ? t("Home address") : addresses[0].label}</b><p className="text-[13px] text-muted">{addresses[0].street}{addresses[0].apartment ? `, ${addresses[0].apartment}` : ""}<br />{t(addresses[0].city)}</p></>
                ) : <p className="mt-2 text-[13px] text-muted">{t("No address saved yet.")}</p>}
              </section>
              <section className="card p-5">
                <div className="flex justify-between"><p className="eyebrow !text-muted">{t("Payment")}</p><Link href="/account?tab=payment" className="text-[12px] font-semibold text-orange-deep">{t("Manage")}</Link></div>
                {[settings.codEnabled && "Cash on delivery", settings.cardOnDelivery && "Card on delivery"].filter((x): x is string => !!x).map((x) => <b key={x} className="mt-2 block text-[14px]">{t(x)}</b>)}
              </section>
            </div>
          </>
        )}

        {tab === "orders" && (
          <section className="card p-5 sm:p-6">
            <h1 className="display mb-3 text-[36px]">{t("My orders")}</h1>
            {ordersTable(orders)}
          </section>
        )}

        {tab === "addresses" && (
          <section>
            <h1 className="display mb-4 text-[36px]">{t("Addresses")}</h1>
            <div className="grid gap-3 md:grid-cols-2">
              {addresses.map((a) => (
                <div key={a.id} className="card p-5">
                  <div className="flex items-center justify-between"><b>{a.label === "Home" ? t("Home address") : a.label}</b>{a.isDefault && <span className="tag tag-peach">{t("Default")}</span>}</div>
                  <p className="mt-1 text-[13px] text-muted">{a.street}{a.apartment ? `, ${a.apartment}` : ""}<br />{t(a.city)}</p>
                  <details className="mt-3"><summary className="cursor-pointer text-[12px] font-semibold text-orange-deep">{t("Edit")}</summary><AddressForm a={a} /></details>
                  <DeleteAddress id={a.id} />
                </div>
              ))}
            </div>
            <div className="card mt-4 p-5"><h2 className="font-bold">{t("Add an address")}</h2><AddressForm /></div>
          </section>
        )}

        {tab === "payment" && (
          <section className="card p-6">
            <h1 className="display mb-3 text-[36px]">{t("Payment methods")}</h1>
            <ul className="space-y-3 text-[14px]">
              <li className="flex items-center justify-between rounded-xl border border-line p-4"><span><b>{t("Cash on delivery")}</b><br /><span className="text-[12px] text-muted">{t("Pay the courier")}</span></span>{settings.codEnabled ? <span className="tag tag-success">{t("Available")}</span> : <span className="tag tag-gray">{t("Off")}</span>}</li>
              <li className="flex items-center justify-between rounded-xl border border-line p-4"><span><b>{t("Card on delivery")}</b><br /><span className="text-[12px] text-muted">{t("Courier brings a terminal")}</span></span>{settings.cardOnDelivery ? <span className="tag tag-success">{t("Available")}</span> : <span className="tag tag-gray">{t("Off")}</span>}</li>
              <li className="flex items-center justify-between rounded-xl border border-dashed border-line-2 p-4"><span><b>{t("Saved cards")}</b><br /><span className="text-[12px] text-muted">{t("Online card payments are coming soon.")}</span></span><span className="tag tag-gray">{t("Soon")}</span></li>
            </ul>
          </section>
        )}

        {tab === "profile" && (
          <div className="grid gap-4 md:grid-cols-2">
            <section className="card p-6"><h1 className="mb-4 text-[18px] font-bold">{t("Profile")}</h1><ProfileForm name={user.name} phone={user.phone ?? ""} email={user.email} newsletter={user.newsletter} /></section>
            <section className="card p-6"><h2 className="mb-4 text-[18px] font-bold">{t("Change password")}</h2><PasswordForm /></section>
          </div>
        )}
      </div>
    </div>
  );
}
