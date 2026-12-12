import Link from "next/link";
import { InstagramIcon } from "@/components/icons";
import { Mail, Phone } from "lucide-react";
import { Logo } from "@/components/Logo";
import { getSettings, menuCategories } from "@/lib/store";
import { isBlank } from "@/lib/format";

export async function Footer() {
  const [s, cats] = await Promise.all([getSettings(), menuCategories()]);
  const ig = s.instagram.replace(/^@/, "");
  const cols = [
    { title: "Shop", links: cats.filter((c) => c.showInMenu).map((c) => [c.name, `/shop/${c.slug}`]) },
    { title: "Help", links: [["Track my order", "/track"], ["Delivery & payment", "/about#faq"], ["Returns", "/about#faq"], ["FAQ", "/about#faq"], ["About us", "/about"]] },
    { title: "Account", links: [["Sign in", "/signin"], ["Create account", "/register"], ["My orders", "/account"], ["Favorites", "/favorites"], ["Cart", "/cart"]] },
  ];
  return (
    <footer className="bg-ink text-white">
      <div className="container-mz grid grid-cols-2 gap-x-6 gap-y-9 py-10 sm:py-12 md:grid-cols-[1.6fr_1fr_1fr_1fr_1.3fr] md:gap-10">
        <div className="col-span-2 md:col-span-1">
          <Logo dark />
          <p className="mt-4 max-w-[260px] text-[13px] leading-relaxed text-white/75">
            Energy drinks, snacks and everyday treats — delivered to your door.
          </p>
          <div className="mt-5 flex gap-3">
            <a href={`https://instagram.com/${ig}`} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"><InstagramIcon size={16} /></a>
            <a href={`mailto:${s.email}`} aria-label="Email" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"><Mail size={16} /></a>
            <a href={!isBlank(s.phone) ? `tel:${s.phone}` : "/about#contact"} aria-label="Phone" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"><Phone size={16} /></a>
          </div>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h3 className="display mb-4 text-[17px] text-orange">{c.title}</h3>
            <ul className="space-y-2.5 text-[13px] text-white/80">
              {c.links.map(([label, href]) => (
                <li key={label}><Link href={href} className="hover:text-white">{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
        <div className="min-w-0">
          <h3 className="display mb-4 text-[17px] text-orange">Contact</h3>
          <ul className="space-y-2.5 text-[13px] text-white/80">
            <li className="break-words text-white">{s.email}</li>
            {!isBlank(s.phone) && <li>Phone: {s.phone}</li>}
            {!isBlank(s.address) && <li>Address: {s.address}</li>}
            {!isBlank(s.openingHours) && <li>Open: {s.openingHours}</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-mz flex flex-col items-center justify-between gap-3 py-5 text-[11px] text-white/60 sm:flex-row">
          <p>© {new Date().getFullYear()} Maallzon. All rights reserved.</p>
          <div className="flex flex-wrap justify-center gap-2">
            {["Visa", "Mastercard", "Cash on delivery"].map((p) => (
              <span key={p} className="rounded-md border border-white/20 px-2.5 py-1 text-white/80">{p}</span>
            ))}
          </div>
          <div className="flex gap-5">
            <Link href="/about#privacy" className="hover:text-white">Privacy</Link>
            <Link href="/about#terms" className="hover:text-white">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
