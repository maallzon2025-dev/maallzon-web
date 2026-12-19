"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";

/** A <select> that writes its value to a URL search param. */
export function ParamSelect({ name, label, value, options, className = "" }: { name: string; /** what a screen reader announces (pass it: the param name is a poor fallback) */ label?: string; value: string; options: [string, string][]; className?: string }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  return (
    <select
      aria-label={label ?? name}
      value={value}
      onChange={(e) => {
        const p = new URLSearchParams(params);
        if (e.target.value) p.set(name, e.target.value);
        else p.delete(name);
        p.delete("page");
        router.push(`${path}?${p}`);
      }}
      className={`field !py-2 text-[13px] ${className}`}
    >
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}

export function RangeSelect({ value }: { value: number }) {
  return <ParamSelect name="days" label="Report period" value={String(value)} options={[["7", "Last 7 days"], ["14", "Last 14 days"], ["30", "Last 30 days"]]} className="!w-auto" />;
}
