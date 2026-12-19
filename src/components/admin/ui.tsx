import Link from "next/link";
import { dateTime, timeOf, uaeDayStart } from "@/lib/format";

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

export function Stat({ label, value, delta, good = true }: { label: string; value: string; delta?: string; good?: boolean | null }) {
  return (
    <div className="rounded-[16px] border border-line bg-white p-5">
      <p className="text-[12px] text-muted">{label}</p>
      <p className="price mt-1 text-[34px] leading-none">{value}</p>
      {delta && (
        <p className={`mt-2 text-[11px] font-semibold ${good == null ? "text-muted" : good ? "text-success" : "text-danger"}`}>
          {good == null ? "" : good ? "▲ " : "▼ "}{delta}
        </p>
      )}
    </div>
  );
}

/** A page number from the URL, kept inside 1..pages (bad or huge values give page 1 or the last page). */
export function clampPage(raw: string | undefined, total: number, per: number) {
  const pages = Math.max(1, Math.ceil(total / per));
  const n = Number(raw);
  return { page: Number.isSafeInteger(n) && n >= 1 ? Math.min(n, pages) : 1, pages };
}

/** "Today, 14:05" / "Yesterday, 09:12" / "12 Dec, 18:40" in UAE time. */
export function when(d: Date) {
  const today = uaeDayStart();
  const yesterday = uaeDayStart(new Date(), 1);
  return d >= today ? `Today, ${timeOf(d)}` : d >= yesterday ? `Yesterday, ${timeOf(d)}` : dateTime(d);
}

export function Pager({ page, pages, href, total, shown }: { page: number; pages: number; href: (p: number) => string; total: number; shown: string }) {
  // 1 … p-1 p p+1 … last
  const set = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...set].sort((a, b) => a - b);
  const nums: number[] = [];
  sorted.forEach((n, i) => {
    if (i && n - sorted[i - 1] > 1) nums.push(n - sorted[i - 1] === 2 ? n - 1 : -n);
    nums.push(n);
  });
  const box = "grid h-8 min-w-8 place-items-center rounded-lg border px-2 font-semibold";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-1 pt-4 text-[12px] text-muted">
      <span>Showing {shown} of {total.toLocaleString("en-US")}</span>
      {pages > 1 && (
        <nav aria-label="Pages" className="flex gap-1.5">
          {page > 1 ? <Link href={href(page - 1)} aria-label="Previous page" className={`${box} border-line-2 bg-white text-ink`}>‹</Link> : <span aria-hidden="true" className={`${box} border-line bg-white text-muted/40`}>‹</span>}
          {nums.map((n) =>
            n < 0 ? <span key={`gap${n}`} className="grid h-8 place-items-center px-1">…</span> : (
              <Link key={n} href={href(n)} aria-current={n === page ? "page" : undefined} className={`${box} ${n === page ? "border-ink bg-ink text-white" : "border-line-2 bg-white text-ink"}`}>{n}</Link>
            ),
          )}
          {page < pages ? <Link href={href(page + 1)} aria-label="Next page" className={`${box} border-line-2 bg-white text-ink`}>›</Link> : <span aria-hidden="true" className={`${box} border-line bg-white text-muted/40`}>›</span>}
        </nav>
      )}
    </div>
  );
}

export const th = "py-2.5 text-left text-[11px] font-medium text-muted";
export const td = "py-3 text-[13px]";
