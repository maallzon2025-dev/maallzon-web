import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, Download } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";
import { getSettings } from "@/lib/store";
import { dayMonth, money, orderNo, plural, STORE_TZ, uaeDayKey, uaeDayStart } from "@/lib/format";
import { PageHead, Panel, Stat, th, td, when } from "@/components/admin/ui";
import { RangeSelect } from "@/components/admin/RangeSelect";
import { StatusPill } from "@/components/admin/StatusPill";
import { ConfirmBig } from "@/components/admin/OrderActions";

export const metadata = { title: "Dashboard" };

const DAY = 86400000;
const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : 0);
/** The "▲ 12.0%" line of a tile; without an earlier period there is nothing to compare with. */
const change = (a: number, b: number, note = "") => (b ? { delta: `${Math.abs(pct(a, b)).toFixed(1)}%${note}`, good: a >= b } : { delta: "No earlier period to compare", good: null });

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireStaff();
  const days = [7, 14, 30].includes(Number((await searchParams).days)) ? Number((await searchParams).days) : 14;
  const today0 = uaeDayStart();
  const start = new Date(today0.getTime() - (days - 1) * DAY);
  const prevStart = new Date(start.getTime() - days * DAY);

  const [orders, prevOrders, newCustomers, prevCustomers, statusGroups, recent, lowStock, settings] = await Promise.all([
    db.order.findMany({ where: { createdAt: { gte: start } }, select: { totalCents: true, createdAt: true, status: true, items: { select: { productId: true, qty: true } } } }),
    db.order.findMany({ where: { createdAt: { gte: prevStart, lt: start } }, select: { totalCents: true, status: true } }),
    db.user.count({ where: { role: "CUSTOMER", createdAt: { gte: start } } }),
    db.user.count({ where: { role: "CUSTOMER", createdAt: { gte: prevStart, lt: start } } }),
    db.order.groupBy({ by: ["status"], _count: true }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    db.product.findMany({ where: { status: { not: "HIDDEN" }, stock: { lte: db.product.fields.lowStockAt } }, orderBy: { stock: "asc" }, take: 5, select: { id: true, name: true, stock: true } }),
    getSettings(),
  ]);
  const [waiting, lastWeekSameDay, lowAll] = await Promise.all([
    db.order.findMany({ where: { status: "PLACED" }, orderBy: { createdAt: "desc" }, take: 5, include: { items: { select: { qty: true } } } }),
    db.order.findMany({ where: { createdAt: { gte: new Date(today0.getTime() - 7 * DAY), lt: new Date(today0.getTime() - 6 * DAY) }, status: { not: "CANCELLED" } }, select: { totalCents: true } }),
    db.product.count({ where: { status: { not: "HIDDEN" }, stock: { lte: db.product.fields.lowStockAt } } }),
  ]);
  const sym = settings.currencySymbol;
  const live = orders.filter((o) => o.status !== "CANCELLED");
  const prevLive = prevOrders.filter((o) => o.status !== "CANCELLED");
  const revenue = live.reduce((s, o) => s + o.totalCents, 0);
  const prevRevenue = prevLive.reduce((s, o) => s + o.totalCents, 0);
  const avg = live.length ? Math.round(revenue / live.length) : 0;
  const prevAvg = prevLive.length ? Math.round(prevRevenue / prevLive.length) : 0;

  const perDay = Array.from({ length: days }, (_, i) => {
    const d = new Date(start.getTime() + i * DAY);
    const total = live.filter((o) => o.createdAt >= d && o.createdAt < new Date(d.getTime() + DAY)).reduce((s, o) => s + o.totalCents, 0);
    return { d, total };
  });
  const max = Math.max(...perDay.map((p) => p.total), 1);
  const scaleMax = Math.ceil(max / 10000) * 10000 || 10000;
  const best = perDay.reduce((a, b) => (b.total > a.total ? b : a), perDay[0]);

  const sold = new Map<string, number>();
  for (const o of live) for (const i of o.items) if (i.productId) sold.set(i.productId, (sold.get(i.productId) ?? 0) + i.qty);
  const topIds = [...sold.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const topProducts = await db.product.findMany({ where: { id: { in: topIds.map(([id]) => id) } }, select: { id: true, name: true, image: true, tint: true } });

  const count = (s: string) => statusGroups.find((g) => g.status === s)?._count ?? 0;
  const statusRows = [
    ["DELIVERED", "Delivered", "bg-success"], ["ON_THE_WAY", "On the way", "bg-[#F5A524]"], ["PACKING", "Packing", "bg-orange"],
    ["CONFIRMED", "Confirmed", "bg-ink"], ["PLACED", "New — waiting", "bg-info"], ["CANCELLED", "Cancelled", "bg-[#B42318]"],
  ] as const;
  const statusTotal = statusRows.reduce((s, [k]) => s + count(k), 0) || 1;
  const low = lowStock;
  const fmtDay = (d: Date) => dayMonth(d);
  const dayNo = (d: Date) => Number(uaeDayKey(d).slice(8));
  const todayTotal = perDay.at(-1)?.total ?? 0;

  const lastWeekTotal = lastWeekSameDay.reduce((a, o) => a + o.totalCents, 0);
  const weekday = new Date(today0.getTime() - 7 * DAY).toLocaleDateString("en-GB", { weekday: "long", timeZone: STORE_TZ });

  return (
    <>
      {/* PHONE VIEW */}
      <div className="-mx-4 -mt-4 lg:hidden">
        <div className="bg-ink px-5 pb-6 pt-5 text-white">
          <p className="text-[12px] text-white/70">Today</p>
          <p className="price text-[40px] leading-none">{money(todayTotal, sym)}</p>
          {lastWeekTotal > 0 && (
            <p className={`mt-1 text-[12px] font-semibold ${todayTotal >= lastWeekTotal ? "text-volt" : "text-red-300"}`}>
              {todayTotal >= lastWeekTotal ? "▲" : "▼"} {Math.abs(pct(todayTotal, lastWeekTotal)).toFixed(0)}% vs last {weekday}
            </p>
          )}
        </div>
        <div className="space-y-4 p-4">
          <div className="grid grid-cols-3 gap-2">
            {([["PLACED", "New", "text-info"], ["PACKING", "Packing", "text-orange-deep"], ["ON_THE_WAY", "On the way", "text-ink"]] as const).map(([k, l, c]) => (
              <Link key={k} href={`/admin/orders?status=${k}`} className="rounded-xl border border-line bg-white p-3">
                <span className="text-[11px] text-muted">{l}</span>
                <b className={`price block text-[28px] leading-tight ${c}`}>{count(k)}</b>
              </Link>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold">Waiting for you</h2>
            <Link href="/admin/orders" className="text-[12px] font-semibold text-orange-deep">All orders</Link>
          </div>
          {waiting.map((o) => (
            <div key={o.id} className="rounded-xl border border-line bg-white p-4">
              <div className="flex justify-between text-[14px]"><b>{orderNo(o.number)}</b><span className="text-[12px] text-muted">{when(o.createdAt)}</span></div>
              <div className="mt-1 flex justify-between text-[13px]"><span>{o.name.split(" ")[0]} {o.name.split(" ")[1]?.[0] ?? ""}{o.name.includes(" ") ? "." : ""} · {((n) => `${n} ${n === 1 ? "item" : "items"}`)(o.items.reduce((a, i) => a + i.qty, 0))}</span><b>{money(o.totalCents, sym)}</b></div>
              <div className="mt-3 grid grid-cols-[1fr_2fr] gap-2">
                <Link href={`/admin/orders/${o.number}`} className="btn btn-ghost btn-sm !rounded-lg">View</Link>
                <ConfirmBig id={o.id} />
              </div>
            </div>
          ))}
          {!waiting.length && <p className="rounded-xl border border-line bg-white p-4 text-[13px] text-muted">No new orders right now.</p>}
          {lowAll > 0 && (
            <Link href="/admin/products?stock=low" className="flex items-center gap-3 rounded-xl bg-danger-soft p-4 text-[13px]">
              <AlertTriangle size={17} className="text-danger" />
              <span className="flex-1"><b>{plural(lowAll, "product")}</b> low or out of stock</span>
              <b className="text-danger">Fix</b>
            </Link>
          )}
        </div>
      </div>

      <div className="hidden lg:block">
      <PageHead title="Dashboard" sub={<>{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: STORE_TZ })}</>}>
        <RangeSelect value={days} />
        <a href={`/admin/export/orders?days=${days}`} className="btn btn-dark btn-sm !rounded-lg"><Download size={14} /> Export report</a>
      </PageHead>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label={`Revenue · ${days} days`} value={money(revenue, sym)} {...change(revenue, prevRevenue, ` vs previous ${days} days`)} />
        <Stat label="Orders" value={String(orders.length)} {...change(orders.length, prevOrders.length)} />
        <Stat label="Average order" value={money(avg, sym)} {...change(avg, prevAvg)} />
        <Stat label="New customers" value={String(newCustomers)} {...change(newCustomers, prevCustomers)} />
      </div>

      <div className="mt-4 grid gap-4 grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <Panel title={`Revenue per day, ${fmtDay(start)} – ${fmtDay(today0)}`} action={<span className="text-[11px] text-muted">Today so far: {money(todayTotal, sym)}</span>}>
          <div className="relative mt-8 flex h-[230px] gap-2 pl-10">
            <div className="absolute inset-y-0 left-0 flex w-9 flex-col justify-between pb-6 text-right text-[10px] text-muted">
              {[5, 4, 3, 2, 1, 0].map((k) => <span key={k}>{sym}{Math.round((scaleMax * k) / 5 / 100)}</span>)}
            </div>
            <div className="pointer-events-none absolute inset-0 left-10 flex flex-col justify-between pb-6">
              {[0, 1, 2, 3, 4, 5].map((k) => <span key={k} className="border-t border-dashed border-line" />)}
            </div>
            {perDay.map((p, i) => {
              const isToday = i === perDay.length - 1;
              return (
                <div key={i} className="group relative flex flex-1 flex-col items-center justify-end">
                  {p === best && p.total > 0 && (
                    <span className="absolute z-10 -translate-y-1 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-[10px] font-semibold text-white" style={{ bottom: `calc(${(p.total / scaleMax) * 100}% * (204/230) + 26px)` }}>
                      {money(p.total, sym)} · {fmtDay(p.d)}
                    </span>
                  )}
                  <div
                    title={`${fmtDay(p.d)}: ${money(p.total, sym)}`}
                    className={`relative w-full max-w-[30px] rounded-t-[4px] transition-opacity group-hover:opacity-80 ${isToday ? "bg-[#F5B98A]" : "bg-orange"}`}
                    style={{ height: `calc((100% - 24px) * ${p.total / scaleMax})` }}
                  />
                  <span className="mt-2 h-4 text-[10px] text-muted">{days <= 14 || i % 3 === 0 ? dayNo(p.d) : ""}</span>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel title="Orders by status">
          <div className="flex h-2.5 overflow-hidden rounded-full">
            {statusRows.map(([k, , c]) => <span key={k} className={c} style={{ width: `${(count(k) / statusTotal) * 100}%` }} />)}
          </div>
          <ul className="mt-4 space-y-2.5 text-[13px]">
            {statusRows.map(([k, label, c]) => (
              <li key={k} className="flex items-center gap-2.5">
                <span className={`h-3 w-3 rounded-sm ${c}`} /> <Link href={`/admin/orders?status=${k}`} className="flex-1 hover:underline">{label}</Link> <b>{count(k)}</b>
              </li>
            ))}
          </ul>
          {count("PLACED") > 0 && (
            <Link href="/admin/orders?status=PLACED" className="mt-5 block rounded-xl bg-peach py-3 text-center text-[12px] font-semibold text-orange-deep">
              {plural(count("PLACED"), "new order")} to confirm →
            </Link>
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <Panel title="Recent orders" action={<Link href="/admin/orders" className="text-[12px] font-semibold text-orange-deep">View all</Link>}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px]">
              <thead><tr className="border-b border-line"><th className={th}>Order</th><th className={th}>Customer</th><th className={th}>Time</th><th className={`${th} !text-right`}>Total</th><th className={`${th} pl-6`}>Status</th></tr></thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id} className="border-b border-line last:border-0">
                    <td className={td}><Link href={`/admin/orders/${o.number}`} className="font-semibold text-orange-deep">{orderNo(o.number)}</Link></td>
                    <td className={td}>{o.name}</td>
                    <td className={`${td} text-muted`}>{when(o.createdAt)}</td>
                    <td className={`${td} text-right font-semibold`}>{money(o.totalCents, sym)}</td>
                    <td className={`${td} pl-6`}><StatusPill status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <div className="space-y-4">
          <Panel title="Top products">
            <ul className="space-y-3">
              {topIds.map(([id, n]) => {
                const p = topProducts.find((x) => x.id === id);
                if (!p) return null;
                return (
                  <li key={id} className="flex items-center gap-3 text-[13px]">
                    <span className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-white"><Image src={p.image} alt="" width={32} height={32} className="h-7 w-auto object-contain" /></span>
                    <span className="flex-1">{p.name}</span><b>{n} sold</b>
                  </li>
                );
              })}
              {!topIds.length && <li className="text-[13px] text-muted">No sales in this period.</li>}
            </ul>
          </Panel>
          <Panel title={<span className="flex items-center gap-2"><AlertTriangle size={16} className="text-danger" /> Low stock</span>}>
            <ul className="space-y-2.5 text-[13px]">
              {low.map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <span className="flex-1">{p.name}</span>
                  <b className="text-danger">{p.stock} left</b>
                  <Link href={`/admin/products/${p.id}#inventory`} className="font-semibold text-orange-deep">Restock</Link>
                </li>
              ))}
              {!low.length && <li className="text-muted">Everything is well stocked.</li>}
            </ul>
          </Panel>
        </div>
      </div>
      </div>
    </>
  );
}
