import Image from "next/image";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";
import { money, shortDate as fmt, uaeDayKey } from "@/lib/format";
import { PageHead, th, td } from "@/components/admin/ui";
import { StatusPill } from "@/components/admin/StatusPill";
import { BannerForm, BannerLive, BannerOrder, DeletePromo, PromoForm } from "@/components/admin/PromoControls";

export const metadata = { title: "Banners & codes" };

const THEME: Record<string, string> = { orange: "bg-orange text-white", dark: "bg-ink text-white", peach: "bg-peach text-ink" };

export default async function PromotionsPage({ searchParams }: { searchParams: Promise<{ banner?: string; saved?: string }> }) {
  await requireStaff();
  const { banner: editBanner, saved } = await searchParams;
  const [banners, codes, categories] = await Promise.all([
    db.banner.findMany({ orderBy: [{ slot: "asc" }, { sortOrder: "asc" }, { id: "asc" }] }),
    db.promoCode.findMany({ orderBy: { createdAt: "asc" } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
  ]);
  const now = new Date();
  const editing = editBanner ? banners.find((b) => b.id === editBanner) : undefined;
  const links = [
    { href: "/shop", label: "All products" },
    { href: "/shop?deals=1", label: "Deals" },
    ...categories.map((c) => ({ href: `/shop/${c.slug}`, label: c.name })),
  ];
  // what a computer shows: the first live main hero and the first two live side banners
  const showing = (b: (typeof banners)[number]) => b.live && (!b.startsAt || b.startsAt <= now);
  const onDesktop = new Set([
    ...banners.filter((b) => b.slot === "HERO" && showing(b)).slice(0, 1),
    ...banners.filter((b) => b.slot === "SIDE" && showing(b)).slice(0, 2),
  ].map((b) => b.id));
  const groups = [
    { slot: "HERO", name: "Main hero banners", list: banners.filter((b) => b.slot === "HERO") },
    { slot: "SIDE", name: "Side banners", list: banners.filter((b) => b.slot !== "HERO") },
  ];
  return (
    <>
      <PageHead title="Banners & codes" sub="Homepage banners and discount codes" />
      {saved === "banner" && <p role="status" className="mb-3 rounded-xl bg-success-soft px-4 py-3 text-[13px] font-semibold text-success">Banner added. It is live on the homepage.</p>}
      {saved === "deleted" && <p role="status" className="mb-3 rounded-xl bg-success-soft px-4 py-3 text-[13px] font-semibold text-success">Banner deleted.</p>}
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-bold">Homepage banners</h2>
        <a href="/admin/promotions?banner=new#banner-form" className="btn btn-primary btn-sm !rounded-lg">+ Add banner</a>
      </div>
      {editBanner && (
        <div id="banner-form" className="mb-5 scroll-mt-24">
          <BannerForm
            key={editing?.id ?? "new"}
            links={links}
            banner={editing && { id: editing.id, slot: editing.slot, eyebrow: editing.eyebrow, title: editing.title, subtitle: editing.subtitle, linkLabel: editing.linkLabel, href: editing.href, theme: editing.theme, image: editing.image, startsAt: editing.startsAt ? uaeDayKey(editing.startsAt) : "", eyebrowAr: editing.eyebrowAr, titleAr: editing.titleAr, subtitleAr: editing.subtitleAr, linkLabelAr: editing.linkLabelAr }}
          />
        </div>
      )}
      {banners.length === 0 && <p className="rounded-[16px] border border-dashed border-line bg-white p-6 text-center text-[13px] text-muted">No banners yet. Add one to show it on the homepage.</p>}
      {groups.map((g) => g.list.length > 0 && (
        <section key={g.slot} className="mb-4">
          <h3 className="mb-2 text-[12px] font-bold uppercase tracking-wide text-muted">{g.name}</h3>
          <div className="grid gap-3 md:grid-cols-3">
            {g.list.map((b, i) => (
              <div key={b.id} className={`overflow-hidden rounded-[16px] border bg-white ${editBanner === b.id ? "border-orange" : "border-line"}`}>
                <a href={`/admin/promotions?banner=${b.id}#banner-form`} className={`relative block h-[110px] overflow-hidden p-4 ${THEME[b.theme] ?? THEME.orange} ${b.live ? "" : "opacity-50"}`}>
                  <p className="display max-w-[55%] whitespace-pre-line text-[22px] leading-[0.95]">{b.title}</p>
                  <Image src={b.image} alt="" width={180} height={110} className="absolute bottom-0 right-2 h-[100px] w-auto object-contain" />
                </a>
                <div className="flex items-center gap-3 p-3.5">
                  <span className="min-w-0 flex-1 text-[12px]">
                    <b className="block truncate text-[13px]">{i + 1}. {b.title.split("\n")[0]}</b>
                    <span className="block truncate text-muted">
                      {!b.live ? "Hidden" : b.startsAt && b.startsAt > now ? `Scheduled · starts ${fmt(b.startsAt)}` : onDesktop.has(b.id) ? "Phone + computer" : "Phone slides only"}
                      {" · "}{b.href}
                    </span>
                  </span>
                  <BannerOrder id={b.id} first={i === 0} last={i === g.list.length - 1} />
                  <BannerLive id={b.id} on={b.live} />
                </div>
                <a href={`/admin/promotions?banner=${b.id}#banner-form`} className="block border-t border-line py-2.5 text-center text-[12px] font-semibold text-orange">Edit</a>
              </div>
            ))}
          </div>
        </section>
      ))}

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="rounded-[16px] border border-line bg-white p-5">
          <h2 className="mb-2 text-[15px] font-bold">Discount codes</h2>
          <div className="overflow-x-auto">
            <table className="stack w-full min-w-[560px]">
              <thead><tr className="border-b border-line"><th className={th}>Code</th><th className={th}>Discount</th><th className={`${th} !text-right`}>Used</th><th className={`${th} pl-6`}>Valid until</th><th className={th}>Status</th><th /></tr></thead>
              <tbody>
                {codes.map((c) => {
                  const status = c.endsAt && c.endsAt < now ? "EXPIRED" : c.usageLimit != null && c.used >= c.usageLimit ? "EXPIRED" : c.startsAt && c.startsAt > now ? "SCHEDULED" : "ACTIVE";
                  return (
                    <tr key={c.id} className="border-b border-line last:border-0">
                      <td className={td}><code className="rounded bg-[#F1EBE5] px-2 py-1 text-[11px] font-bold">{c.code}</code></td>
                      <td className={`${td} max-sm:w-[calc(100%-110px)]`}>{c.description}{c.minOrderCents ? <span className="text-muted"> · min {money(c.minOrderCents)}</span> : null}</td>
                      <td className={`${td} text-right`}><span className="sm:hidden">Used </span>{c.used}{c.usageLimit != null ? ` / ${c.usageLimit}` : ""}</td>
                      <td className={`${td} pl-6`}>{c.startsAt && c.startsAt > now ? `Starts ${fmt(c.startsAt)}` : c.endsAt ? fmt(c.endsAt) : "No end date"}</td>
                      <td className={td}><StatusPill status={status} /></td>
                      <td className={`${td} text-right max-sm:ms-auto`}><DeletePromo id={c.id} code={c.code} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
        <PromoForm />
      </div>
    </>
  );
}
