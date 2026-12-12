import Link from "next/link";
import { getT } from "@/lib/i18n/server";

export async function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  const t = await getT();
  return (
    <nav aria-label={t("Breadcrumb")} className="py-4 text-[12px]">
      {items.map((it, i) => (
        <span key={i}>
          {i > 0 && <span className="mx-2 text-muted">/</span>}
          {it.href ? <Link href={it.href} className="text-orange-deep hover:underline">{it.label}</Link> : <span className="font-medium">{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}
