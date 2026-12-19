"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

export function AdminSearch() {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const q = ref.current?.value.trim() ?? "";
        if (!q) return;
        // order numbers and phones go to orders, emails to customers, everything else to products
        if (q.includes("@")) return router.push(`/admin/customers?q=${encodeURIComponent(q)}`);
        router.push(/^#?(mz-?)?\+?[\d\s()-]{3,}$/i.test(q) ? `/admin/orders?q=${encodeURIComponent(q)}` : `/admin/products?q=${encodeURIComponent(q)}`);
      }}
      className="flex h-10 items-center gap-2 rounded-xl border border-line-2 bg-admin-bg px-3"
    >
      <Search size={15} className="text-muted" />
      <input ref={ref} placeholder="Search orders, products, customers..." aria-label="Search admin" className="min-w-0 flex-1 bg-transparent text-[13px] outline-none" />
      <kbd className="rounded border border-line-2 bg-white px-1.5 text-[10px] text-muted">/</kbd>
    </form>
  );
}
