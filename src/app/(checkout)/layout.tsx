import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { Logo } from "@/components/Logo";
import { getSettings } from "@/lib/store";

export default async function CheckoutLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="container-mz flex h-[68px] items-center justify-between">
          <Logo size={32} />
          <span className="hidden items-center gap-1.5 text-[12px] font-semibold text-success sm:flex"><Lock size={13} /> Secure checkout</span>
          <Link href="/cart" className="flex items-center gap-1.5 text-[12px] font-semibold text-orange-deep"><ArrowLeft size={13} /> Back to cart</Link>
        </div>
      </header>
      <main className="min-h-[70vh]">{children}</main>
      <footer className="border-t border-line bg-white">
        <div className="container-mz flex h-14 items-center justify-between text-[11px] text-muted">
          <span>© {new Date().getFullYear()} Maallzon</span>
          <span>Questions? <a href={`mailto:${s.email}`} className="text-orange-deep underline">{s.email}</a></span>
        </div>
      </footer>
    </>
  );
}
