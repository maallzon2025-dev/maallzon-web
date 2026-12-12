import Image from "next/image";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/admin";
import { money } from "@/lib/format";
import { PageHead, th, td } from "@/components/admin/ui";
import { StatusPill } from "@/components/admin/StatusPill";
import { BannerForm, BannerLive, DeletePromo, PromoForm } from "@/components/admin/PromoControls";

export const metadata = { title: "Promotions" };

const THEME: Record<string, string> = { orange: "bg-orange text-white", dark: "bg-ink text-white", peach: "bg-peach text-ink" };
const fmt = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default async function PromotionsPage({ searchParams }: { searchParams: Promise<{ banner?: string }> }) {
  await requireStaff();
  const { banner: editBanner } = await searchParams;
  const [banners, codes] = await Promise.all([
    db.banner.findMany({ orderBy: [{ slot: "asc" }, { sortOrder: "asc" }] }),
    db.promoCode.findMany({ orderBy: { createdAt: "asc" } }),
  ]);
  const now = new Date();
  const editing = editBanner ? banners.find((b) => b.id === editBanner) : undefined;
  return (
    <>
      <PageHead title="Promotions" sub="Homepage banners and discount codes" />
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[15px] font-bold">Homepage banners</h2>
        <a href="/admin/promotions?banner=new#banner-form" className="btn btn-ghost btn-sm !rounded-lg">+ Add banner</a>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {banners.map((b) => (
          <div key={b.id} className="overflow-hidden rounded-[16px] border border-line bg-white">
            <a href={`/admin/promotions?banner=${b.id}#banner-form`} className={`relative block h-[110px] overflow-hidden p-4 ${THEME[b.theme] ?? THEME.orange}`}>
              <p className="display max-w-[55%] whitespace-pre-line text-[22px] leading-[0.95]">{b.title}</p>
              <Image src={b.image} alt="" width={180} height={110} className="absolute bottom-0 right-2 h-[100px] w-auto object-contain" />
            </a>
            <div className="flex items-center gap-3 p-3.5">
              <span className="flex-1 text-[12px]">
                <b className="block text-[13px]">{b.slot === "HERO" ? "Main hero" : b.title.split("\n")[0]}</b>
                <span className="text-muted">{b.startsAt && b.startsAt > now ? `Scheduled · starts ${fmt(b.startsAt)}` : `Links to: ${b.href}`}</span>
              </span>
              <BannerLive id={b.id} on={b.live} />
            </div>
          </div>
        ))}
      </div>
      {editBanner && (
        <div id="banner-form" className="mt-4 scroll-mt-24">
          <BannerForm
            key={editing?.id ?? "new"}
            banner={editing && { id: editing.id, slot: editing.slot, eyebrow: editing.eyebrow, title: editing.title, subtitle: editing.subtitle, linkLabel: editing.linkLabel, href: editing.href, theme: editing.theme, image: editing.image, startsAt: editing.startsAt?.toISOString().slice(0, 10) ?? "" }}
          />
        </div>
      )}

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="rounded-[16px] border border-line bg-white p-5">
          <h2 className="mb-2 text-[15px] font-bold">Discount codes</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead><tr className="border-b border-line"><th className={th}>Code</th><th className={th}>Discount</th><th className={`${th} !text-right`}>Used</th><th className={`${th} pl-6`}>Valid until</th><th className={th}>Status</th><th /></tr></thead>
              <tbody>
                {codes.map((c) => {
                  const status = c.endsAt && c.endsAt < now ? "EXPIRED" : c.usageLimit != null && c.used >= c.usageLimit ? "EXPIRED" : c.startsAt && c.startsAt > now ? "SCHEDULED" : "ACTIVE";
                  return (
                    <tr key={c.id} className="border-b border-line last:border-0">
                      <td className={td}><code className="rounded bg-[#F1EBE5] px-2 py-1 text-[11px] font-bold">{c.code}</code></td>
                      <td className={td}>{c.description}{c.minOrderCents ? <span className="text-muted"> · min {money(c.minOrderCents)}</span> : null}</td>
                      <td className={`${td} text-right`}>{c.used}{c.usageLimit != null ? ` / ${c.usageLimit}` : ""}</td>
                      <td className={`${td} pl-6`}>{c.startsAt && c.startsAt > now ? `Starts ${fmt(c.startsAt)}` : c.endsAt ? fmt(c.endsAt) : "No end date"}</td>
                      <td className={td}><StatusPill status={status} /></td>
                      <td className={`${td} text-right`}><DeletePromo id={c.id} code={c.code} /></td>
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
