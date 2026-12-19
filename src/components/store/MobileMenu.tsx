"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Heart, Info, Menu, MessageCircle, Tag, Truck, X, ShoppingBag } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { useT } from "@/components/LocaleProvider";
import { LocaleSwitch } from "./LocaleSwitch";

type Cat = { slug: string; name: string; image: string | null; tint: string };

/** Phone menu (design: "Store on the phone — Menu"): sign-in card, categories with pictures, quick links. */
export function MobileMenu({ categories, userName, instagram }: { categories: Cat[]; userName: string | null; instagram: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    document.documentElement.toggleAttribute("data-overlay", open);
    return () => { document.body.style.overflow = ""; document.documentElement.removeAttribute("data-overlay"); };
  }, [open]);
  const ig = instagram.replace(/^@/, "");
  const close = () => setOpen(false);

  return (
    <>
      <button className="-me-1 p-1.5 md:hidden" aria-label={t("Open menu")} onClick={() => setOpen(true)}>
        <Menu size={24} />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-white md:hidden" role="dialog" aria-modal="true" aria-label={t("Menu")}>
          <div className="flex items-center justify-between px-4 py-3">
            <Link href="/" onClick={close} className="flex items-center gap-2">
              <LogoMark size={30} />
              <span className="display text-[24px]">Maallzon</span>
            </Link>
            <button aria-label={t("Close menu")} onClick={close} className="grid h-10 w-10 place-items-center rounded-full bg-[#F1ECE7]"><X size={20} /></button>
          </div>

          <div className="px-4">
            {userName ? (
              <div className="rounded-[18px] bg-orange p-4 text-white">
                <p className="display text-[24px] leading-tight">{t("Hi, {name}", { name: userName })}</p>
                <Link href="/account" onClick={close} className="btn btn-dark mt-3 w-full">{t("My account")}</Link>
              </div>
            ) : (
              <div className="rounded-[18px] bg-orange p-4 text-white">
                <p className="display text-[24px] leading-tight">{t("Sign in for faster checkout")}</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Link href="/signin" onClick={close} className="btn btn-dark !py-2.5 text-[13px]">{t("Sign in")}</Link>
                  <Link href="/register" onClick={close} className="btn bg-white !py-2.5 text-[13px] text-ink">{t("Create account")}</Link>
                </div>
              </div>
            )}

            <p className="mt-5 mb-1 text-[11px] font-bold tracking-[0.14em] text-muted uppercase">{t("Shop")}</p>
            <nav className="flex flex-col">
              {categories.map((c) => (
                <Link key={c.slug} href={`/shop/${c.slug}`} onClick={close} className="flex items-center gap-3 border-b border-line py-2.5 text-[15px] font-medium">
                  <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl" style={{ background: c.tint }}>
                    {c.image ? <Image src={c.image} alt="" width={40} height={40} className="h-8 w-auto object-contain" /> : <ShoppingBag size={18} className="text-orange-deep" />}
                  </span>
                  <span className="flex-1">{t(c.name)}</span>
                  <ChevronRight size={18} className="text-muted flip-rtl" />
                </Link>
              ))}
              <Link href="/shop?deals=1" onClick={close} className="flex items-center gap-3 border-b border-line py-2.5 text-[15px] font-semibold text-orange-deep">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-peach"><Tag size={18} /></span>
                <span className="flex-1">{t("Deals of the week")}</span>
                <ChevronRight size={18} className="flip-rtl" />
              </Link>
            </nav>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {[
                [Heart, "Favorites", "/favorites"],
                [Truck, "Track order", "/track"],
                [MessageCircle, "Help & contact", "/about#contact"],
                [Info, "About us", "/about"],
              ].map(([Icon, label, href]) => {
                const I = Icon as typeof Heart;
                return (
                  <Link key={label as string} href={href as string} onClick={close} className="flex items-center gap-2.5 rounded-xl bg-[#FFF3EA] px-3.5 py-3 text-[13px] font-medium">
                    <I size={16} className="text-orange-deep" /> {t(label as string)}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="mt-auto flex items-center justify-between px-4 pb-6 pt-8 text-[13px]">
            <LocaleSwitch tone="light" />
            {ig && <a href={`https://instagram.com/${ig}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-orange-deep">@{ig}</a>}
          </div>
        </div>
      )}
    </>
  );
}
