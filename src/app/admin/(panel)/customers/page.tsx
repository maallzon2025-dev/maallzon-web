import Link from "next/link";
import { Download, Search } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";
import { getSettings } from "@/lib/store";
import { dayMonth, money, phoneDisplay, shortDate, uaeDayKey, uaeDayStart } from "@/lib/format";
import { clampPage, PageHead, Stat, th, td } from "@/components/admin/ui";
import { ParamSelect } from "@/components/admin/RangeSelect";

export const metadata = { title: "Customers" };
const PER = 10;
const AVATAR = ["bg-orange text-white", "bg-peach text-orange-deep", "bg-info-soft text-info", "bg-success-soft text-success", "bg-[#FDE3E7] text-[#B4235A]", "bg-[#F1EBE5] text-ink"];

function lastSeen(d?: Date) {
  if (!d) return "—";
  if (d >= uaeDayStart()) return "Today";
  if (d >= uaeDayStart(new Date(), 1)) return "Yesterday";
  return dayMonth(d);
}

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; tag?: string; page?: string; view?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const monthStart = uaeDayStart(new Date(), Number(uaeDayKey(new Date()).slice(8)) - 1); // the 1st, UAE time
  const q = sp.q?.trim();
  const [users, settings, newThisMonth] = await Promise.all([
    db.user.findMany({
      where: { role: "CUSTOMER", ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { phone: { contains: q, mode: "insensitive" } }] } : {}) },
      include: { orders: { select: { totalCents: true, status: true, createdAt: true, number: true }, orderBy: { createdAt: "desc" } } },
      orderBy: { createdAt: "desc" },
    }),
    getSettings(),
    db.user.count({ where: { role: "CUSTOMER", createdAt: { gte: monthStart } } }),
  ]);
  const rows = users.map((u) => {
    const live = u.orders.filter((o) => o.status !== "CANCELLED");
    const tag = live.length >= 5 ? "Regular" : u.createdAt >= monthStart ? "New" : "";
    return { ...u, count: live.length, spent: live.reduce((s, o) => s + o.totalCents, 0), last: u.orders[0]?.createdAt, tag };
  });
  const repeat = rows.length ? Math.round((rows.filter((r) => r.count > 1).length / rows.length) * 100) : 0;
  let filtered = rows;
  if (sp.tag === "regular") filtered = rows.filter((r) => r.tag === "Regular");
  if (sp.tag === "new") filtered = rows.filter((r) => r.tag === "New");
  if (sp.tag === "none") filtered = rows.filter((r) => r.count === 0);
  const total = filtered.length;
  const { page } = clampPage(sp.page, total, PER);
  const pageRows = filtered.slice((page - 1) * PER, page * PER);
  const view = sp.view ? rows.find((r) => r.id === sp.view) : undefined;
  const qs = (p: number) => {
    const s = new URLSearchParams(Object.entries({ ...sp, page: String(p), view: "" }).filter(([, v]) => v) as [string, string][]);
    return `/admin/customers?${s}`;
  };

  return (
    <>
      <PageHead title="Customers" sub="Everyone who has an account">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- file download */}
        <a href="/admin/export/subscribers" className="btn btn-ghost btn-sm !rounded-lg"><Download size={14} /> Newsletter emails</a>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- file download */}
        <a href="/admin/export/customers" className="btn btn-ghost btn-sm !rounded-lg"><Download size={14} /> Export list</a>
      </PageHead>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Total customers" value={rows.length.toLocaleString("en-US")} />
        <Stat label="New this month" value={String(newThisMonth)} />
        <Stat label="Ordered more than once" value={`${repeat}%`} />
      </div>

      {view && (
        <section className="mt-4 rounded-[16px] border border-orange/40 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-bold">{view.name}</h2>
              <p className="text-[12px] text-muted">{view.email}{view.phone ? ` · ${phoneDisplay(view.phone) || view.phone}` : ""} · customer since {shortDate(view.createdAt)}{view.newsletter ? " · newsletter" : ""}</p>
            </div>
            <Link href={qs(page)} className="text-[12px] font-semibold text-orange-deep">Close</Link>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {view.orders.slice(0, 12).map((o) => (
              <Link key={o.number} href={`/admin/orders/${o.number}`} className="rounded-lg border border-line px-3 py-1.5 text-[12px]">
                <b className="text-orange-deep">#MZ-{o.number}</b> · {money(o.totalCents, settings.currencySymbol)}
              </Link>
            ))}
            {!view.orders.length && <p className="text-[13px] text-muted">No orders yet.</p>}
          </div>
        </section>
      )}

      <div className="mt-4 rounded-[16px] border border-line bg-white p-4">
        <div className="mb-2 grid gap-2 sm:grid-cols-[2fr_1fr]">
          <form action="/admin/customers" className="flex h-10 items-center gap-2 rounded-xl border border-line-2 px-3">
            <Search size={15} className="text-muted" />
            <input name="q" aria-label="Search customers" defaultValue={q} placeholder="Name, email or phone" className="flex-1 bg-transparent text-[13px] outline-none" />
          </form>
          <ParamSelect name="tag" label="Customer group" value={sp.tag ?? ""} options={[["", "All customers"], ["regular", "Regulars (5+ orders)"], ["new", "New this month"], ["none", "No orders yet"]]} />
        </div>
        <div className="overflow-x-auto">
          <table className="stack w-full min-w-[760px]">
            <thead><tr className="border-b border-line"><th className={th}>Customer</th><th className={th}>Phone</th><th className={`${th} !text-right`}>Orders</th><th className={`${th} !text-right`}>Total spent</th><th className={`${th} pl-6`}>Last order</th><th className={th}>Tag</th><th className={`${th} !text-right`}>Action</th></tr></thead>
            <tbody>
              {pageRows.map((u, i) => (
                <tr key={u.id} className="border-b border-line last:border-0">
                  <td className={`${td} max-sm:w-[calc(100%-48px)]`}>
                    <span className="flex items-center gap-3">
                      <span className={`grid h-9 w-9 place-items-center rounded-full text-[12px] font-bold ${AVATAR[i % AVATAR.length]}`}>{u.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
                      <span><b className="block">{u.name}</b><span className="text-[11px] text-muted">{u.email}</span></span>
                    </span>
                  </td>
                  <td className={`${td} text-muted max-sm:order-last max-sm:ms-12`}>{u.phone ? phoneDisplay(u.phone) || u.phone : "—"}</td>
                  <td className={`${td} text-right max-sm:order-last`}>{u.count}<span className="sm:hidden"> order{u.count === 1 ? "" : "s"}</span></td>
                  <td className={`${td} text-right font-semibold max-sm:order-last`}>{money(u.spent, settings.currencySymbol)}</td>
                  <td className={`${td} pl-6 max-sm:!hidden`}>{lastSeen(u.last)}</td>
                  <td className={`${td} max-sm:order-last`}>
                    {u.tag === "Regular" && <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-bold text-white">Regular</span>}
                    {u.tag === "New" && <span className="rounded-full bg-info-soft px-2.5 py-1 text-[10px] font-bold text-info">New</span>}
                  </td>
                  <td className={`${td} text-right max-sm:ms-auto`}><Link href={`${qs(page)}&view=${u.id}`} className="font-semibold text-orange-deep">View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!pageRows.length && <p className="py-10 text-center text-[13px] text-muted">No customers found.</p>}
        </div>
        <div className="flex items-center justify-between border-t border-line pt-4 text-[12px] text-muted">
          <span>Showing {total ? `${(page - 1) * PER + 1}–${Math.min(total, page * PER)}` : 0} of {total.toLocaleString("en-US")}</span>
          <span className="flex gap-2">
            {page > 1 && <Link href={qs(page - 1)} className="btn btn-ghost btn-sm !rounded-lg">Previous</Link>}
            {page * PER < total && <Link href={qs(page + 1)} className="btn btn-dark btn-sm !rounded-lg">Next</Link>}
          </span>
        </div>
      </div>
    </>
  );
}
