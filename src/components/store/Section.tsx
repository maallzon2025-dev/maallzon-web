import Link from "next/link";

export function SectionHead({
  eyebrow, title, link, children,
}: { eyebrow?: string; title: string; link?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h2 className="display text-[34px] sm:text-[40px]">{title}</h2>
      </div>
      {children}
      {link && (
        <Link href={link.href} className="text-[13px] font-semibold text-orange-deep hover:underline">
          {link.label} <span className="inline-block flip-rtl">→</span>
        </Link>
      )}
    </div>
  );
}
