import Link from "next/link";

export function PageHead({ title, sub, back, children }: { title: React.ReactNode; sub?: React.ReactNode; back?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {back && <Link href={back.href} className="mb-1 block text-[12px] font-semibold text-orange-deep">← {back.label}</Link>}
        <h1 className="text-[26px] font-bold tracking-tight">{title}</h1>
        {sub && <p className="text-[12px] text-muted">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className = "" }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-[16px] border border-line bg-white p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-[15px] font-bold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, delta, good = true }: { label: string; value: string; delta?: string; good?: boolean }) {
  return (
    <div className="rounded-[16px] border border-line bg-white p-5">
      <p className="text-[12px] text-muted">{label}</p>
      <p className="price mt-1 text-[34px] leading-none">{value}</p>
      {delta && <p className={`mt-2 text-[11px] font-semibold ${good ? "text-success" : "text-danger"}`}>{good ? "▲" : "▼"} {delta}</p>}
    </div>
  );
}

export function Pager({ page, pages, href, total, shown }: { page: number; pages: number; href: (p: number) => string; total: number; shown: string }) {
  const nums = pages <= 6 ? Array.from({ length: pages }, (_, i) => i + 1) : [1, 2, 3, -1, pages];
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-1 pt-4 text-[12px] text-muted">
      <span>Showing {shown} of {total}</span>
      {pages > 1 && (
        <div className="flex gap-1.5">
          {nums.map((n, i) =>
            n < 0 ? <span key={`gap${i}`} className="px-1">…</span> : (
              <Link key={n} href={href(n)} className={`grid h-8 min-w-8 place-items-center rounded-lg border px-2 font-semibold ${n === page ? "border-ink bg-ink text-white" : "border-line-2 bg-white text-ink"}`}>{n}</Link>
            ),
          )}
        </div>
      )}
    </div>
  );
}

export const th = "py-2.5 text-left text-[11px] font-medium text-muted";
export const td = "py-3 text-[13px]";
