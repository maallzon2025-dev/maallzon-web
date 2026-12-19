import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { getT } from "@/lib/i18n/server";

export async function AuthShell({
  side, title, subtitle, children, perks, dark = false,
}: { side: React.ReactNode; title: string; subtitle: React.ReactNode; children: React.ReactNode; perks?: string[]; dark?: boolean }) {
  const t = await getT();
  return (
    <div className="min-h-screen bg-cream lg:grid lg:grid-cols-2">
      <aside className={`relative hidden overflow-hidden p-10 text-white lg:flex lg:flex-col ${dark ? "bg-ink" : "bg-orange"}`}>
        <div className={`pointer-events-none absolute end-[-120px] top-[110px] h-[520px] w-[520px] rounded-full ${dark ? "bg-[#3a2416]" : "bg-white/[0.12]"}`} />
        <Link href="/" className="relative flex items-center gap-2.5">
          <Image src="/brand/logo-mark-white.png" alt="" width={30} height={37} />
          <span className="display text-[24px]">Maallzon</span>
        </Link>
        <div className="relative mt-auto mb-auto max-w-[420px]">
          <h2 className={`display text-[64px] ${dark ? "[&_em]:not-italic [&_em]:text-orange" : ""}`}>{side}</h2>
          {perks ? (
            <ul className="mt-5 space-y-2.5 text-[14px] text-white/85">
              {perks.map((p) => <li key={p} className="flex items-center gap-2.5"><span className="grid h-5 w-5 place-items-center rounded-full bg-orange"><Check size={12} /></span>{p}</li>)}
            </ul>
          ) : (
            <p className="mt-4 text-[15px] text-white/90">{t("Sign in to track orders, save addresses and reorder favourites in one tap.")}</p>
          )}
        </div>
        <Image src="/img/hero-cans.png" alt="" width={568} height={475} loading="eager" className="relative -mb-10 w-[420px] [mask-image:radial-gradient(ellipse_at_center,#000_60%,transparent_76%)]" />
      </aside>
      {/* phones & tablets (design): orange welcome header */}
      <div className={`relative overflow-hidden rounded-b-[28px] px-5 pb-7 pt-5 text-white lg:hidden ${dark ? "bg-ink" : "bg-orange"}`}>
        <div className={`pointer-events-none absolute -end-16 -top-10 h-[260px] w-[260px] rounded-full ${dark ? "bg-[#3a2416]" : "bg-white/[0.12]"}`} />
        <Link href="/" className="relative flex items-center gap-2">
          <Image src="/brand/logo-mark-white.png" alt="" width={24} height={30} />
          <span className="display text-[22px]">Maallzon</span>
        </Link>
        <p className={`display relative mt-4 max-w-[62%] text-[44px] leading-[0.92] ${dark ? "[&_em]:not-italic [&_em]:text-orange" : ""}`}>{side}</p>
        <Image src="/img/hero-cans.png" alt="" width={568} height={475} loading="eager" className="absolute bottom-0 end-0 max-h-[150px] w-[46%] max-w-[230px] object-contain object-bottom [mask-image:radial-gradient(ellipse_at_center,#000_60%,transparent_76%)]" />
      </div>
      <main className="flex justify-center bg-cream px-5 py-6 lg:items-center lg:py-12">
        <div className="w-full max-w-[420px]">
          <Link href="/" className="mb-5 inline-flex items-center gap-1.5 text-[12px] font-semibold text-orange-deep"><ArrowLeft size={13} className="flip-rtl" /> {t("Back to shop")}</Link>
          <h1 className="display text-[30px] lg:text-[44px]">{title}</h1>
          <p className="mt-1 mb-6 text-[13px] text-muted">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
