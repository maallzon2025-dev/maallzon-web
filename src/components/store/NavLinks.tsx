"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  const active = (href: string) =>
    href === "/" ? path === "/" : href === "/shop" ? path === "/shop" : path.startsWith(href);
  return (
    <nav className="flex h-full min-w-0 items-center gap-4 overflow-x-auto no-scrollbar pe-6 [mask-image:linear-gradient(to_right,#000_calc(100%-24px),transparent)] rtl:[mask-image:linear-gradient(to_left,#000_calc(100%-24px),transparent)] lg:max-xl:gap-3.5 xl:gap-7">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={`relative flex h-full items-center whitespace-nowrap text-[13px] font-medium lg:max-xl:text-[12.5px] transition-colors ${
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
