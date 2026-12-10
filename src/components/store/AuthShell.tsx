import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";

export function AuthShell({
  side, title, subtitle, children, perks, dark = false,
}: { side: React.ReactNode; title: string; subtitle: React.ReactNode; children: React.ReactNode; perks?: string[]; dark?: boolean }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className={`relative hidden overflow-hidden p-10 text-white lg:flex lg:flex-col ${dark ? "bg-ink" : "bg-orange"}`}>
        <div className={`pointer-events-none absolute right-[-120px] top-[110px] h-[520px] w-[520px] rounded-full ${dark ? "bg-[#3a2416]" : "bg-white/[0.12]"}`} />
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
            <p className="mt-4 text-[15px] text-white/90">Sign in to track orders, reorder favourites in one tap and get member-only deals.</p>
          )}
        </div>
        <Image src="/img/hero-cans.png" alt="" width={568} height={475} className="relative -mb-10 w-[420px] [mask-image:radial-gradient(ellipse_at_center,#000_60%,transparent_76%)]" />
      </aside>
      <main className="flex items-center justify-center bg-cream px-5 py-12">
        <div className="w-full max-w-[420px]">
          <Link href="/" className="mb-5 inline-flex items-center gap-1.5 text-[12px] font-semibold text-orange-deep"><ArrowLeft size={13} /> Back to shop</Link>
          <h1 className="display text-[44px]">{title}</h1>
          <p className="mt-1 mb-6 text-[13px] text-muted">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
