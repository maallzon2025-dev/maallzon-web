import Link from "next/link";
import { InstagramIcon } from "@/components/icons";
import { Mail, Phone } from "lucide-react";
import { Logo } from "@/components/Logo";
import { getSettings, menuCategories } from "@/lib/store";
import { currentUser } from "@/lib/session";
import { isBlank, phoneDisplay, telHref } from "@/lib/format";
import { getT } from "@/lib/i18n/server";

export async function Footer() {
  const [s, cats, t, user] = await Promise.all([getSettings(), menuCategories(), getT(), currentUser()]);
  const ig = s.instagram.replace(/^@/, "");
  const cols = [
    { title: "Shop", links: cats.filter((c) => c.showInMenu).map((c) => [t(c.name), `/shop/${c.slug}`]) },
    { title: "Help", links: [["Track my order", "/track"], ["Delivery & payment", "/about#faq-delivery"], ["Returns", "/about#faq-returns"], ["FAQ", "/about#faq"], ["About us", "/about"]] },
    { title: "Account", links: [...(user ? [["My account", "/account"]] : [["Sign in", "/signin"], ["Create account", "/register"]]), ["My orders", "/account?tab=orders"], ["Favorites", "/favorites"], ["Cart", "/cart"]] },
  ];
  return (
    <footer className="bg-ink text-white">
      <div className="container-mz grid grid-cols-2 gap-x-6 gap-y-9 py-10 sm:py-12 md:grid-cols-[1.6fr_1fr_1fr_1fr_1.3fr] md:gap-10">
        <div className="col-span-2 md:col-span-1">
          <Logo dark />
          <p className="mt-4 max-w-[260px] text-[13px] leading-relaxed text-white/75">
            {t("Energy drinks, snacks and everyday treats — delivered to your door.")}
          </p>
          <div className="mt-5 flex gap-3">
            {ig && <a href={`https://instagram.com/${ig}`} target="_blank" rel="noopener noreferrer" aria-label={t("Instagram")} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"><InstagramIcon size={16} /></a>}
            <a href={`mailto:${s.email}`} aria-label={t("Email")} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"><Mail size={16} /></a>
            <a href={!isBlank(s.phone) ? telHref(s.phone) : "/about#contact"} aria-label={t("Phone")} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"><Phone size={16} /></a>
          </div>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h3 className="display mb-4 text-[17px] text-orange">{t(c.title)}</h3>
            <ul className="space-y-2.5 text-[13px] text-white/80">
              {c.links.map(([label, href]) => (
                <li key={label + href}><Link href={href} className="hover:text-white">{c.title === "Shop" ? label : t(label)}</Link></li>
              ))}
            </ul>
          </div>
        ))}
        <div className="min-w-0">
          <h3 className="display mb-4 text-[17px] text-orange">{t("Contact")}</h3>
          <ul className="space-y-2.5 text-[13px] text-white/80">
            <li className="break-words text-white">{s.email}</li>
            {!isBlank(s.phone) && <li><a href={telHref(s.phone)} className="hover:text-white">{t("Phone: {phone}", { phone: `\u2066${phoneDisplay(s.phone)}\u2069` })}</a></li>}
            {!isBlank(s.address) && <li>{t("Address: {address}", { address: s.address })}</li>}
            {!isBlank(s.openingHours) && <li>{t("Open: {hours}", { hours: s.openingHours })}</li>}
          </ul>
          {/* who the seller is (Admin → Settings); hidden while empty */}
          {(s.legalName || s.tradeLicence || s.vatTrn) && (
            <ul className="mt-4 space-y-1 text-[11px] text-white/60">
              {s.legalName && <li><bdi>{s.legalName}</bdi></li>}
              {s.tradeLicence && <li>{t("Trade licence: {n}", { n: s.tradeLicence })}</li>}
              {s.vatTrn && <li>{t("VAT TRN: {n}", { n: s.vatTrn })}</li>}
            </ul>
          )}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-mz flex flex-col items-center justify-between gap-3 py-5 text-[11px] text-white/60 sm:flex-row">
          <p>{t("© {year} Maallzon. All rights reserved.", { year: new Date().getFullYear() })}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {[...(s.cardOnDelivery || s.onlinePayments ? ["Visa", "Mastercard"] : []), ...(s.codEnabled ? ["Cash on delivery"] : [])].map((p) => (
              <span key={p} className="rounded-md border border-white/20 px-2.5 py-1 text-white/80">{t(p)}</span>
            ))}
          </div>
          <div className="flex gap-5">
            <Link href="/privacy" className="hover:text-white">{t("Privacy")}</Link>
            <Link href="/terms" className="hover:text-white">{t("Terms")}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
