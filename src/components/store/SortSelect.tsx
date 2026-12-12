"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useT } from "@/components/LocaleProvider";

export function SortSelect({ value, options }: { value: string; options: { v: string; l: string }[] }) {
  const t = useT();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  return (
    <label className="flex items-center gap-2 text-[12px] text-muted">
      {t("Sort by")}
      <select
        value={value}
        onChange={(e) => {
          const p = new URLSearchParams(params);
          p.set("sort", e.target.value);
          p.delete("page");
          router.push(`${path}?${p}`);
        }}
        className="field !w-auto !py-2 !pr-8 text-[13px] font-semibold text-ink"
      >
        {options.map((o) => (
          <option key={o.v} value={o.v}>{t(o.l)}</option>
        ))}
      </select>
    </label>
  );
}
