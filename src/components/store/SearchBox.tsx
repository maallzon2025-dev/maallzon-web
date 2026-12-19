"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { useMoney, useT } from "@/components/LocaleProvider";
import { LinkPending } from "./LinkPending";

type Result = {
  products: { slug: string; name: string; priceCents: number; image: string; tint: string }[];
  categories: { slug: string; name: string }[];
  total: number;
};

const POPULAR = ["zero sugar", "chips", "red bull"];

function highlight(name: string, q: string) {
  const i = name.toLowerCase().indexOf(q.toLowerCase());
  if (!q || i < 0) return name;
  return (
    <>
      {name.slice(0, i)}
      <b className="font-bold">{name.slice(i, i + q.length)}</b>
      {name.slice(i + q.length)}
    </>
  );
}

export function SearchBox({ big = false, compact = false }: { big?: boolean; compact?: boolean }) {
  const tr = useT();
  const fmt = useMoney();
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(big ? params.get("q") ?? "" : "");
  const [res, setRes] = useState<Result | null>(null);
  // the list is open "at" one address: tapping a result keeps it open (with a spinner on that row)
  // until the new page shows, then it closes by itself because the address changed
  const here = usePathname() + "?" + params.toString();
  const [openAt, setOpenAt] = useState<string | null>(null);
  // forget it once the address changes, so coming back here later doesn't reopen an old list
  const [seenAt, setSeenAt] = useState(here);
  if (seenAt !== here) {
    setSeenAt(here);
    setOpenAt(null);
  }
  const open = openAt === here;
  const setOpen = (v: boolean) => setOpenAt(v ? here : null);
  // a result that points at the page already shown won't change the address: close the list by hand
  const closeIfHere = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const u = new URL(e.currentTarget.href);
    if (u.pathname + "?" + u.searchParams.toString() === here) setOpenAt(null);
  };
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (!term) return;
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(term)}`);
        if (r.ok) setRes(await r.json());
      } catch {
        /* offline: keep previous results */
      }
    }, 150);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpenAt(null);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  }

  const show = open && q.trim() && res && (res.products.length > 0 || res.categories.length > 0);

  return (
    <div ref={box} className="relative w-full">
      <form
        onSubmit={submit}
        role="search"
        className={`flex items-center rounded-full bg-cream ps-4 pe-1 transition-colors ${
          big ? "h-[60px] border-2 border-ink bg-white ps-5" : compact ? "h-11 rounded-2xl border border-transparent !bg-[#F1ECE7] focus-within:border-orange" : "h-11 border border-line-2 focus-within:border-orange"
        }`}
      >
        <Search size={big ? 22 : 16} className="shrink-0 text-muted" />
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder={compact ? tr("Search drinks, snacks, brands...") : tr("Search energy drinks, chips, sweets...")}
          aria-label={tr("Search products")}
          className={`min-w-0 flex-1 bg-transparent px-3 outline-none placeholder:text-muted/80 ${big ? "text-lg" : "text-[13px]"}`}
        />
        {big && q && (
          <button type="button" aria-label={tr("Clear")} onClick={() => setQ("")} className="me-2 grid h-10 w-10 place-items-center rounded-full bg-[#F3ECE6]">
            <X size={18} />
          </button>
        )}
        {!compact && <button className={`btn btn-primary ${big ? "h-[48px] px-7 text-[15px]" : "h-9 px-5 text-[13px]"}`}>{tr("Search")}</button>}
      </form>

      {show && (
        <div className="absolute start-0 end-0 top-[calc(100%+8px)] z-40 grid gap-4 rounded-2xl border border-line bg-white p-4 shadow-xl sm:grid-cols-[1.6fr_1fr]">
          <div>
            <p className="eyebrow mb-2 !text-muted">{tr("Products")}</p>
            {res!.products.map((p) => (
              <Link
                key={p.slug}
                href={`/product/${p.slug}`}
                onClick={closeIfHere}
                className="relative flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-cream active:bg-cream"
              >
                <LinkPending />
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-line bg-white">
                  <Image src={p.image} alt="" width={40} height={40} className="h-9 w-9 object-contain" />
                </span>
                <span className="flex-1 text-[14px]">{highlight(p.name, q.trim())}</span>
                <span className="text-[14px] font-bold">{fmt(p.priceCents)}</span>
              </Link>
            ))}
            {res!.total > res!.products.length && (
              <Link href={`/search?q=${encodeURIComponent(q.trim())}`} onClick={closeIfHere} className="block px-2 py-2 text-[13px] font-semibold text-orange-deep hover:underline">
                {tr("See all {n} results", { n: res!.total })}
              </Link>
            )}
          </div>
          <div className="sm:border-s sm:border-line sm:ps-4">
            {res!.categories.length > 0 && (
              <>
                <p className="eyebrow mb-2 !text-muted">{tr("Categories")}</p>
                <div className="mb-4 flex flex-col gap-1.5">
                  {res!.categories.map((c) => (
                    <Link key={c.slug} href={`/shop/${c.slug}`} onClick={() => setOpenAt(null)} className="text-[14px] font-semibold text-orange-deep hover:underline">
                      {tr(c.name)} <span className="inline-block flip-rtl">→</span>
                    </Link>
                  ))}
                </div>
              </>
            )}
            <p className="eyebrow mb-2 !text-muted">{tr("Popular searches")}</p>
            <div className="flex flex-wrap gap-2">
              {POPULAR.map((s) => (
                <Link key={s} href={`/search?q=${encodeURIComponent(s)}`} onClick={() => setOpenAt(null)} className="rounded-full bg-[#F3ECE6] px-3 py-1 text-[12px]">
                  {tr(s)}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
