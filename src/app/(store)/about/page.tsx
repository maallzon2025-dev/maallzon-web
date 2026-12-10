import Image from "next/image";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { InstagramIcon } from "@/components/icons";
import { getSettings } from "@/lib/store";
import { money } from "@/lib/format";
import { ContactForm } from "@/components/store/ContactForm";

export const metadata = { title: "About, contact & FAQ" };

export default async function AboutPage() {
  const s = await getSettings();
  const city = s.city || "[YOUR CITY]";
  const faq = [
    ["How fast is delivery?", `We deliver across ${city} in [DELIVERY TIME]. Orders over ${money(s.freeDeliveryOver, s.currencySymbol)} get free delivery.`],
    ["Which payment methods do you accept?", "Cash on delivery and card on delivery (the courier brings a terminal). Online card payment is coming soon."],
    ["Is there a minimum order?", "No — order a single can if you like. Delivery is free above the free-delivery amount."],
    ["Can I return a product?", "Unopened products can be returned within 14 days. If something arrives damaged, message us and we'll replace it."],
    ["Do you sell in bulk for shops or events?", "Yes! Send us a message with what you need and we'll reply with a price for 6, 12 and 24 packs."],
  ];
  const ig = s.instagram.replace(/^@/, "");
  return (
    <div className="container-mz pb-16 pt-6">
      <section className="relative overflow-hidden rounded-[24px] bg-orange p-8 text-white sm:p-12">
        <span className="tag tag-dark !px-3 !py-1.5 !text-[10px] tracking-[0.14em] uppercase">About us</span>
        <h1 className="display mt-5 max-w-[560px] text-[48px] sm:text-[64px]">Your shop for energy &amp; snacks.</h1>
        <p className="mt-4 max-w-[460px] text-[14px] text-white/90">
          Maallzon brings energy drinks, chips, sweets and everyday snacks to your door. [Add a short story about how and why the shop started.]
        </p>
        <Image src="/brand/logo-mark-white.png" alt="" width={202} height={253} className="absolute right-12 top-1/2 hidden w-[150px] -translate-y-1/2 md:block" />
      </section>

      <section id="contact" className="mt-4 grid scroll-mt-6 grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          [Mail, "Email", s.email, `mailto:${s.email}`],
          [InstagramIcon, "Instagram", s.instagram, `https://instagram.com/${ig}`],
          [Phone, "Phone / WhatsApp", s.phone || "[PHONE]", s.phone ? `tel:${s.phone}` : undefined],
          [Clock, "Opening hours", s.openingHours || "[OPENING HOURS]", undefined],
        ].map(([Icon, label, value, href]) => {
          const I = Icon as typeof Mail;
          const body = (
            <>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-peach text-orange-deep"><I size={17} /></span>
              <p className="mt-4 text-[11px] text-muted">{label as string}</p>
              <p className="truncate text-[14px] font-bold">{value as string}</p>
            </>
          );
          return href ? <a key={label as string} href={href as string} className="card p-5 hover:border-orange">{body}</a> : <div key={label as string} className="card p-5">{body}</div>;
        })}
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <div className="card p-6 sm:p-8">
          <h2 className="display text-[34px]">Send us a message</h2>
          <p className="mt-1 text-[13px] text-muted">Questions, bulk orders or a product you&apos;d like us to stock — we reply quickly.</p>
          <ContactForm />
        </div>
        <div className="flex flex-col gap-3">
          <div className="grid min-h-[260px] flex-1 place-items-center overflow-hidden rounded-[18px] bg-[#EFE6DC] text-[13px] text-muted">
            {s.address ? (
              <iframe
                title="Store map"
                className="h-full min-h-[260px] w-full border-0"
                loading="lazy"
                src={`https://www.google.com/maps?q=${encodeURIComponent(`${s.address}, ${s.city}`)}&output=embed`}
              />
            ) : "Store map — add your address in Admin → Settings"}
          </div>
          <div className="flex items-center gap-3 rounded-[18px] bg-ink p-4 text-white">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-orange"><MapPin size={18} /></span>
            <span><b className="block text-[14px]">Visit or pick up</b><span className="text-[12px] text-white/70">{s.address || "[STORE ADDRESS]"}, {city}</span></span>
          </div>
        </div>
      </section>

      <section id="faq" className="card mt-4 scroll-mt-6 p-6 sm:p-8">
        <h2 className="display text-[34px]">FAQ</h2>
        <div className="mt-3 divide-y divide-line border-t border-line">
          {faq.map(([q, a], i) => (
            <details key={q} open={i === 0} className="group py-4">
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
        <div className="card p-6"><h2 className="text-[16px] font-bold">Terms</h2><p className="mt-2 text-[13px] text-muted">[Add your store terms: ordering, delivery, returns, pricing errors.]</p></div>
        <div id="privacy" className="card scroll-mt-6 p-6"><h2 className="text-[16px] font-bold">Privacy</h2><p className="mt-2 text-[13px] text-muted">We use your name, phone, email and address only to deliver your orders and, if you opt in, to send offers. [Add your full privacy policy.]</p></div>
      </section>
    </div>
  );
}
