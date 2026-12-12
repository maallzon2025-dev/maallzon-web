"use client";

import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { useT } from "@/components/LocaleProvider";

/** Pages that, on phones, use their own app-style bar (design) instead of the store header. */
const APP_PAGES = [/^\/shop(\/|$)/, /^\/product\//, /^\/cart$/, /^\/search$/];

export function HeaderGate({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return APP_PAGES.some((r) => r.test(path)) ? <div className="max-md:hidden">{children}</div> : <>{children}</>;
}

/** On phones the cart and product pages end in a fixed bar, as in the design: no footer there. */
export function FooterGate({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return /^\/cart$|^\/product\//.test(path) ? <div className="max-md:hidden">{children}</div> : <>{children}</>;
}

/** Phone top bar: back arrow, big title, optional action on the right. Hidden from md up. */
export function PhoneBar({ title, back = "/", right, children }: { title?: React.ReactNode; back?: string; right?: React.ReactNode; children?: React.ReactNode }) {
  const t = useT();
  const router = useRouter();
  function goBack() {
    // same-site history: go back; opened from outside: go to the fallback page
    if (window.history.length > 1 && document.referrer.startsWith(window.location.origin)) router.back();
    else router.push(back);
  }
  return (
    <div className="sticky top-0 z-30 -mx-4 mb-3 flex h-14 items-center gap-2 border-b border-line bg-white px-3 md:hidden">
      <button type="button" onClick={goBack} aria-label={t("Back")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full">
        <ChevronLeft size={24} className="flip-rtl" />
      </button>
      {children ?? <h1 className="display min-w-0 flex-1 truncate text-[24px] leading-none">{title}</h1>}
      {right}
    </div>
  );
}

/** Opens the filters sheet (the <details id="filters"> of the catalog) on phones and tablets. */
export function FilterButton({ count }: { count: number }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={() => { const d = document.getElementById("filters") as HTMLDetailsElement | null; if (d) d.open = true; }}
      className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-line-2 bg-white text-[13px] font-semibold"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 6h18M7 12h10M10 18h4" /></svg>
      {t("Filters")}
      {count > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-orange px-1 text-[10px] text-white">{count}</span>}
    </button>
  );
}
