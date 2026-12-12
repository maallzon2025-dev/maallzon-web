"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  const active = (href: string) =>
    href === "/" ? path === "/" : href === "/shop" ? path === "/shop" : path.startsWith(href);
  return (
    <nav className="flex h-full min-w-0 items-center gap-5 overflow-x-auto no-scrollbar lg:gap-7">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={`relative flex h-full items-center whitespace-nowrap text-[13px] font-medium transition-colors ${
            active(l.href) ? "text-orange-deep font-semibold" : "text-ink hover:text-orange-deep"
          }`}
        >
          {l.label}
          {active(l.href) && <span className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-orange" />}
        </Link>
      ))}
    </nav>
  );
}
