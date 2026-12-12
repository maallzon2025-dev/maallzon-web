import Link from "next/link";
import { ArrowLeft, ChevronLeft, Lock } from "lucide-react";
import { Logo } from "@/components/Logo";
import { getSettings } from "@/lib/store";
import { getT } from "@/lib/i18n/server";

export default async function CheckoutLayout({ children }: { children: React.ReactNode }) {
  const [s, t] = await Promise.all([getSettings(), getT()]);
  return (
    <>
      {/* phones (design): app bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-white px-3 md:hidden">
        <Link href="/cart" aria-label={t("Back to cart")} className="grid h-10 w-10 place-items-center"><ChevronLeft size={24} className="flip-rtl" /></Link>
        <h1 className="display flex-1 text-[24px] leading-none">{t("Checkout")}</h1>
        <span className="flex items-center gap-1 pe-1 text-[12px] font-semibold text-success"><Lock size={13} /> {t("Secure")}</span>
      </header>
      <header className="border-b border-line bg-white max-md:hidden">
        <div className="container-mz flex h-[68px] items-center justify-between">
          <Logo size={32} />
          <span className="hidden items-center gap-1.5 text-[12px] font-semibold text-success sm:flex"><Lock size={13} /> {t("Secure checkout")}</span>
          <Link href="/cart" className="flex items-center gap-1.5 text-[12px] font-semibold text-orange-deep"><ArrowLeft size={13} className="flip-rtl" /> {t("Back to cart")}</Link>
        </div>
      </header>
      <main className="min-h-[70vh]">{children}</main>
      <footer className="border-t border-line bg-white max-md:hidden">
        <div className="container-mz flex h-14 items-center justify-between text-[11px] text-muted">
          <span>© {new Date().getFullYear()} Maallzon</span>
          <span>{t("Questions?")} <a href={`mailto:${s.email}`} className="text-orange-deep underline">{s.email}</a></span>
        </div>
      </footer>
    </>
  );
}
