import Image from "next/image";
import Link from "next/link";

export function LogoMark({ size = 36, dark = false, className = "" }: { size?: number; dark?: boolean; className?: string }) {
  return (
    <Image
      src={dark ? "/brand/logo-mark-dark.png" : "/brand/logo-mark.png"}
      alt=""
      width={Math.round(size * 0.8)}
      height={size}
      className={className}
      priority
    />
  );
}

export function Logo({ dark = false, size = 36, sub }: { dark?: boolean; size?: number; sub?: string }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 shrink-0" aria-label="Maallzon home">
      <LogoMark size={size} dark={dark} />
      <span className="leading-none">
        <span className={`display block text-[26px] tracking-[0.02em] ${dark ? "text-white" : "text-ink"}`}>Maallzon</span>
        {sub && <span className="block text-[9px] font-bold tracking-[0.2em] text-orange uppercase mt-0.5">{sub}</span>}
      </span>
    </Link>
  );
}
