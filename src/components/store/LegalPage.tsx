import Link from "next/link";
import { Globe2 } from "lucide-react";
import { getT } from "@/lib/i18n/server";

export type LegalSection = { id: string; title: string; body: React.ReactNode };

/** Shared layout for the Terms and Privacy pages: title, export notice, contents list, numbered sections. */
export async function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro: React.ReactNode; sections: LegalSection[] }) {
  const t = await getT();
  return (
    <div className="container-mz pb-16 pt-6">
      <div className="mx-auto max-w-[820px]">
        <p className="text-[12px] text-muted"><Link href="/" className="hover:text-orange-deep">{t("Home")}</Link> / {title}</p>
        <h1 className="display mt-3 text-[40px] leading-[0.95] sm:text-[56px]">{title}</h1>
        <p className="mt-2 text-[12px] text-muted">{t("Last updated: {date}", { date: updated })}</p>

        <div className="mt-6 flex gap-3 rounded-2xl border-[1.5px] border-orange bg-[#FFF3EA] p-4 sm:p-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-orange text-white"><Globe2 size={20} /></span>
          <div className="text-[13.5px] leading-relaxed">
            <b className="block text-[15px]">{t("All products are sold for export")}</b>
            {t("Every product offered on this website is sold and supplied for export purposes only. By placing an order you confirm that the goods are bought for export and that you will meet the customs, import and product rules of the destination country.")}
          </div>
        </div>

        <div className="mt-6 text-[14px] leading-relaxed text-ink/85">{intro}</div>

        <nav aria-label={t("Contents")} className="card mt-6 p-5">
          <p className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">{t("Contents")}</p>
          <ol className="mt-2 grid gap-1.5 text-[13px] sm:grid-cols-2">
            {sections.map((s, i) => (
              <li key={s.id}><a href={`#${s.id}`} className="hover:text-orange-deep">{i + 1}. {s.title}</a></li>
            ))}
          </ol>
        </nav>

        <div className="mt-6 space-y-4">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="card scroll-mt-20 p-5 sm:p-6">
              <h2 className="text-[17px] font-bold">{i + 1}. {s.title}</h2>
              <div className="mt-2 space-y-2 text-[13.5px] leading-relaxed text-ink/80 [&_li]:ms-5 [&_li]:list-disc [&_ul]:space-y-1">{s.body}</div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
