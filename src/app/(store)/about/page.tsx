import Image from "next/image";
import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { InstagramIcon } from "@/components/icons";
import { getDelivery, getSettings } from "@/lib/store";
import { isBlank, phoneDisplay, telHref, waHref } from "@/lib/format";
import { getMoney, getT } from "@/lib/i18n/server";
import { ContactForm } from "@/components/store/ContactForm";
import { FaqHash } from "./FaqHash";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("About, contact & FAQ") };
}

export default async function AboutPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const [s, t, fmt, d, { topic }] = await Promise.all([getSettings(), getT(), getMoney(), getDelivery(), searchParams]);
  const city = isBlank(s.city) ? "" : s.city;
  const hasAddress = !isBlank(s.address);
  const deliveryText = [
    city ? t("We deliver fast across {city}.", { city: t(city) }) : t("We deliver fast."),
    !isBlank(d.time) && t("Usual delivery time: {time}.", { time: t(d.time) }),
    d.feeCents ? t("Delivery costs {amount}.", { amount: fmt(d.feeCents) }) : t("Delivery is free."),
    d.feeCents > 0 && d.freeOverCents != null && t("Orders over {amount} get free delivery.", { amount: fmt(d.freeOverCents) }),
  ].filter(Boolean).join(" ");
  const pay = [s.codEnabled && t("Cash on delivery"), s.cardOnDelivery && t("Card on delivery (the courier brings a terminal)"), s.onlinePayments && t("Pay online")].filter(Boolean).join(t(", "));
  const faq: [string, string, string][] = [
    ["export", t("Are your products for export?"), t("Yes. All products are sold and supplied for export purposes only. The buyer takes care of customs and import rules in the destination country — see our Terms & Conditions.")],
    ["delivery", t("How fast is delivery and what does it cost?"), deliveryText],
    ["payment", t("Which payment methods do you accept?"), `${pay}.`],
    ["minimum", t("Is there a minimum order?"), t("No — order a single can if you like.")],
    ["returns", t("Can I return a product?"), t("Unopened products can be returned within 14 days. If something arrives damaged, message us and we'll replace it.")],
    ["bulk", t("Do you sell in bulk for shops or events?"), t("Yes! Send us a message with what you need and we'll reply with a price for 6, 12 and 24 packs.")],
  ];
  const ig = s.instagram.replace(/^@/, "");
  return (
    <div className="container-mz pb-16 pt-6">
      <FaqHash />
      <section className="relative overflow-hidden rounded-[24px] bg-orange p-8 text-white sm:p-12">
        <span className="tag tag-dark !px-3 !py-1.5 !text-[10px] tracking-[0.14em] uppercase">{t("About us")}</span>
        <h1 className="display mt-5 max-w-[560px] text-[48px] sm:text-[64px]">{t("Your shop for energy & snacks.")}</h1>
        <p className="mt-4 max-w-[460px] text-[14px] text-white/90">
          {t("Maallzon brings energy drinks, chips, sweets and everyday snacks to your door.")}
        </p>
        <Image src="/brand/logo-mark-white.png" alt="" width={202} height={253} className="absolute end-12 top-1/2 hidden w-[150px] -translate-y-1/2 md:block" />
      </section>

      <section id="contact" className="mt-4 grid scroll-mt-6 grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
        {[
          [Mail, "Email", s.email, `mailto:${s.email}`],
          [InstagramIcon, "Instagram", s.instagram, `https://instagram.com/${ig}`],
          [Phone, "Phone", isBlank(s.phone) ? "" : phoneDisplay(s.phone), telHref(s.phone)],
          [MessageCircle, "WhatsApp", isBlank(s.phone) ? "" : phoneDisplay(s.phone), waHref(s.phone)],
          [Clock, "Opening hours", s.openingHours, undefined],
        ].filter(([, , value]) => !isBlank(value as string)).map(([Icon, label, value, href]) => {
          const I = Icon as typeof Mail;
          const body = (
            <>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-peach text-orange-deep"><I size={17} /></span>
              <p className="mt-4 text-[11px] text-muted">{t(label as string)}</p>
              <p className="truncate text-[14px] font-bold" title={value as string}><bdi>{value as string}</bdi></p>
            </>
          );
          return href ? <a key={label as string} href={href as string} className="card p-5 hover:border-orange">{body}</a> : <div key={label as string} className="card p-5">{body}</div>;
        })}
      </section>

      <section className={`mt-4 grid gap-4 ${hasAddress ? "lg:grid-cols-[1.15fr_1fr]" : ""}`}>
        <div className="card p-6 sm:p-8">
          <h2 className="display text-[34px]">{t("Send us a message")}</h2>
          <p className="mt-1 text-[13px] text-muted">{t("Questions, bulk orders or a product you'd like us to stock — we reply quickly.")}</p>
          <ContactForm topic={topic === "account" ? "Account or password" : undefined} />
        </div>
        {/* map and pick-up card only once the store address is set in Admin → Settings */}
        {hasAddress && <div className="flex flex-col gap-3">
          <div className="grid min-h-[260px] flex-1 place-items-center overflow-hidden rounded-[18px] bg-[#EFE6DC] text-[13px] text-muted">
            {s.address ? (
              <iframe
                title={t("Store map")}
                className="h-full min-h-[260px] w-full border-0"
                loading="lazy"
                src={`https://www.google.com/maps?q=${encodeURIComponent(`${s.address}, ${s.city}`)}&output=embed`}
              />
            ) : t("Store map — add your address in Admin → Settings")}
          </div>
          <div className="flex items-center gap-3 rounded-[18px] bg-ink p-4 text-white">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-orange"><MapPin size={18} /></span>
            <span><b className="block text-[14px]">{t("Visit or pick up")}</b><span className="text-[12px] text-white/70">{s.address}{city ? `, ${t(city)}` : ""}</span></span>
          </div>
        </div>}
      </section>

      <section id="faq" className="card mt-4 scroll-mt-6 p-6 sm:p-8">
        <h2 className="display text-[34px]">{t("FAQ")}</h2>
        <div className="mt-3 divide-y divide-line border-t border-line">
          {faq.map(([id, q, a], i) => (
            <details key={id} id={`faq-${id}`} open={i === 0} className="group scroll-mt-20 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between text-[14px] font-semibold">
                {q}
                <span className="grid h-7 w-7 place-items-center rounded-full bg-[#F3ECE6] text-[16px] group-open:after:content-['−'] after:content-['+']" />
              </summary>
              <p className="mt-3 text-[13px] text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="terms" className="mt-4 grid scroll-mt-6 gap-4 md:grid-cols-2">
        <Link href="/terms" className="card p-6 hover:border-orange"><h2 className="text-[16px] font-bold">{t("Terms & Conditions")} <span className="inline-block flip-rtl">→</span></h2><p className="mt-2 text-[13px] text-muted">{t("All products are sold for export. Ordering, payment, delivery, returns and liability.")}</p></Link>
        <Link id="privacy" href="/privacy" className="card scroll-mt-6 p-6 hover:border-orange"><h2 className="text-[16px] font-bold">{t("Privacy Policy")} <span className="inline-block flip-rtl">→</span></h2><p className="mt-2 text-[13px] text-muted">{t("What data we collect, how we use it for delivery and export, and your rights.")}</p></Link>
      </section>
    </div>
  );
}
