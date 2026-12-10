import Link from "next/link";
import { Download, Search } from "lucide-react";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";
import { getSettings } from "@/lib/store";
import { money, orderNo, PAYMENT_LABEL, timeOf } from "@/lib/format";
import type { Prisma } from "@/generated/prisma/client";
import { PageHead, Pager, th, td } from "@/components/admin/ui";
import { StatusPill } from "@/components/admin/StatusPill";
import { ParamSelect } from "@/components/admin/RangeSelect";
import { ConfirmButton } from "@/components/admin/OrderActions";

export const metadata = { title: "Orders" };
const PER = 12;

const TABS = [["", "All"], ["PLACED", "New"], ["PACKING", "Packing"], ["ON_THE_WAY", "On the way"], ["DELIVERED", "Delivered"], ["CANCELLED", "Cancelled"]] as const;

function when(d: Date) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const y = new Date(today.getTime() - 86400000);
  const day = d >= today ? "Today" : d >= y ? "Yesterday" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return `${day}, ${timeOf(d)}`;
}

type SP = { status?: string; q?: string; range?: string; pay?: string; page?: string };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireStaff(["OWNER", "MANAGER", "COURIER"]);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const base: Prisma.OrderWhereInput = user.role === "COURIER" ? { courierId: user.id } : {};
  const and: Prisma.OrderWhereInput[] = [base];
  if (sp.q) {
    const num = parseInt(sp.q.replace(/\D/g, ""));
    and.push({ OR: [{ name: { contains: sp.q, mode: "insensitive" } }, { phone: { contains: sp.q, mode: "insensitive" } }, { email: { contains: sp.q, mode: "insensitive" } }, ...(num ? [{ number: num }] : [])] });
  }
  if (sp.range) {
    const d = new Date(); d.setHours(0, 0, 0, 0);
    const from = sp.range === "today" ? d : new Date(d.getTime() - (Number(sp.range) - 1) * 86400000);
    and.push({ createdAt: { gte: from } });
  }
  if (sp.pay) and.push({ paymentMethod: sp.pay });
  const where: Prisma.OrderWhereInput = { AND: [...and, ...(sp.status ? [{ status: sp.status }] : [])] };

  const [orders, total, groups, settings] = await Promise.all([
    db.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER, include: { items: { select: { qty: true } } } }),
    db.order.count({ where }),
    db.order.groupBy({ by: ["status"], where: { AND: and }, _count: true }),
    getSettings(),
  ]);
  const count = (s: string) => (s ? groups.find((g) => g.status === s)?._count ?? 0 : groups.reduce((a, g) => a + g._count, 0));
  const qs = (patch: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/admin/orders${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <PageHead title={user.role === "COURIER" ? "My deliveries" : "Orders"} sub={`${count("PLACED")} new orders waiting for confirmation`}>
        {user.role !== "COURIER" && (
          // eslint-disable-next-line @next/next/no-html-link-for-pages -- file download
          <a href="/admin/export/orders" className="btn btn-ghost btn-sm !rounded-lg"><Download size={14} /> Export</a>
        )}
      </PageHead>

      <div className="mb-4 flex gap-5 overflow-x-auto border-b border-line no-scrollbar">
        {TABS.map(([k, l]) => (
          <Link key={k} href={qs({ status: k || undefined, page: undefined })} className={`flex items-center gap-2 whitespace-nowrap border-b-2 pb-2.5 text-[13px] font-medium ${(sp.status ?? "") === k ? "border-ink text-ink" : "border-transparent text-muted"}`}>
            {l} <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${(sp.status ?? "") === k ? "bg-ink text-white" : "bg-[#EAE4DD]"}`}>{count(k)}</span>
          </Link>
        ))}
      </div>

      <div className="mb-4 grid gap-2 sm:grid-cols-[1.6fr_1fr_1fr]">
        <form className="flex h-10 items-center gap-2 rounded-xl border border-line-2 bg-white px-3" action="/admin/orders">
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          <Search size={15} className="text-muted" />
          <input name="q" defaultValue={sp.q} placeholder="Order number, customer or phone" className="flex-1 bg-transparent text-[13px] outline-none" />
        </form>
        <ParamSelect name="range" value={sp.range ?? ""} options={[["", "Any date"], ["today", "Today"], ["7", "Last 7 days"], ["30", "Last 30 days"]]} />
        <ParamSelect name="pay" value={sp.pay ?? ""} options={[["", "All payments"], ["COD", "Cash on delivery"], ["CARD_ON_DELIVERY", "Card on delivery"], ["ONLINE", "Paid online"]]} />
      </div>

      <div className="space-y-2 sm:hidden">
        {orders.map((o) => (
          <Link key={o.id} href={`/admin/orders/${o.number}`} className="block rounded-xl border border-line bg-white p-4">
            <div className="flex items-center justify-between"><b className="text-[14px] text-orange-deep">{orderNo(o.number)}</b><StatusPill status={o.status} /></div>
            <div className="mt-1.5 flex justify-between text-[13px]"><span>{o.name} · {o.items.reduce((s, i) => s + i.qty, 0)} items</span><b>{money(o.totalCents, settings.currencySymbol)}</b></div>
            <p className="mt-0.5 text-[11px] text-muted">{when(o.createdAt)} · {PAYMENT_LABEL[o.paymentMethod]}</p>
          </Link>
        ))}
        {!orders.length && <p className="py-10 text-center text-[13px] text-muted">No orders found.</p>}
      </div>

      <div className="rounded-[16px] border border-line bg-white p-4 max-sm:!border-0 max-sm:!bg-transparent max-sm:!p-0">
        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full min-w-[820px]">
            <thead><tr className="border-b border-line"><th className={th}>Order</th><th className={th}>Date</th><th className={th}>Customer</th><th className={`${th} !text-right`}>Items</th><th className={`${th} !text-right`}>Total</th><th className={`${th} pl-6`}>Payment</th><th className={th}>Status</th><th className={`${th} !text-right`}>Action</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-line last:border-0">
                  <td className={td}><Link href={`/admin/orders/${o.number}`} className="font-semibold text-orange-deep">{orderNo(o.number)}</Link></td>
                  <td className={`${td} text-muted`}>{when(o.createdAt)}</td>
                  <td className={td}><b className="block">{o.name}</b><span className="text-[11px] text-muted">{o.phone}</span></td>
                  <td className={`${td} text-right`}>{o.items.reduce((s, i) => s + i.qty, 0)}</td>
                  <td className={`${td} text-right font-semibold`}>{money(o.totalCents, settings.currencySymbol)}</td>
                  <td className={`${td} pl-6`}>{o.paymentStatus === "PAID" && o.paymentMethod === "ONLINE" ? "Paid online" : PAYMENT_LABEL[o.paymentMethod]}</td>
                  <td className={td}><StatusPill status={o.status} /></td>
                  <td className={`${td} text-right`}>
                    {o.status === "PLACED" && user.role !== "COURIER" ? <ConfirmButton id={o.id} /> : <Link href={`/admin/orders/${o.number}`} className="font-semibold text-orange-deep">Open</Link>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!orders.length && <p className="py-10 text-center text-[13px] text-muted">No orders found.</p>}
        </div>
        <Pager page={page} pages={Math.ceil(total / PER)} total={total} shown={total ? `${(page - 1) * PER + 1}–${Math.min(total, page * PER)}` : "0"} href={(n) => qs({ page: String(n) })} />
      </div>
    </>
  );
}
