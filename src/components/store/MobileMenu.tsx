"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="md:hidden -ml-1 p-1.5" aria-label="Open menu" onClick={() => setOpen(true)}>
        <Menu size={22} />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[82%] max-w-[320px] bg-white p-5 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <span className="display text-2xl">Menu</span>
              <button aria-label="Close menu" onClick={() => setOpen(false)}><X size={22} /></button>
            </div>
            <nav className="flex flex-col">
              {links.map((l) => (
                <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="border-b border-line py-3 text-[15px] font-medium">
                  {l.label}
                </Link>
              ))}
              <Link href="/account" onClick={() => setOpen(false)} className="border-b border-line py-3 text-[15px] font-medium">My account</Link>
              <Link href="/track" onClick={() => setOpen(false)} className="border-b border-line py-3 text-[15px] font-medium">Track order</Link>
              <Link href="/about" onClick={() => setOpen(false)} className="py-3 text-[15px] font-medium">Help &amp; contact</Link>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
