"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, Share2 } from "lucide-react";
import { FavButton } from "./CardButtons";
import { useT } from "@/components/LocaleProvider";
import { canGoBack } from "@/components/NavTracker";

// photos are shown as they are, on plain white (no coloured backdrop)
export function Gallery({ images, name, badges, productId, fav }: { images: string[]; name: string; badges: React.ReactNode; productId: string; fav: boolean }) {
  const t = useT();
  const [i, setI] = useState(0);
  const [slide, setSlide] = useState(0);
  const [copied, setCopied] = useState(false);
  const router = useRouter();
  const pics = images.slice(0, 4);

  function back() {
    if (canGoBack()) router.back();
    else router.push("/shop");
  }
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: name, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }
    } catch { /* cancelled */ }
  }

  return (
    <div>
      {/* phones (design): full-width swipeable photos with back / share / favourite on top */}
      <div className="relative -mx-4 border-b border-line bg-white md:hidden">
        <div
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
          onScroll={(e) => setSlide(Math.round(Math.abs(e.currentTarget.scrollLeft) / e.currentTarget.clientWidth))}
        >
          {pics.map((src, k) => (
            <div key={src + k} className="relative aspect-square w-full shrink-0 snap-start">
              {/* the photo sits 9% in from each side, so ~82% of the screen width. This copy is hidden from md up:
                  "1vw" there makes the browser pick a tiny file (a vw value also keeps the small widths in srcset) */}
              <div className="absolute inset-[9%]">
                <Image src={src} alt={k === 0 ? name : ""} fill sizes="(min-width: 768px) 1vw, 82vw" preload={k === 0} loading={k === 0 ? "eager" : "lazy"} fetchPriority={k === 0 ? "high" : "auto"} className="object-contain" />
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={back} aria-label={t("Back")} className="absolute start-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white shadow-sm"><ChevronLeft size={22} className="flip-rtl" /></button>
        <div className="absolute end-4 top-4 flex gap-2">
          <button type="button" onClick={share} aria-label={t("Share")} className="grid h-10 w-10 place-items-center rounded-full bg-white shadow-sm">{copied ? <Check size={18} className="text-success" /> : <Share2 size={18} />}</button>
          <FavButton id={productId} active={fav} size="lg" />
        </div>
        <div role="status" aria-live="polite" className={copied ? "absolute end-4 top-16 rounded-full bg-ink px-3 py-1.5 text-[12px] font-semibold text-white shadow" : "sr-only"}>
          {copied ? t("Link copied") : ""}
        </div>
        <div className="absolute bottom-4 start-4 flex flex-col items-start gap-2">{badges}</div>
        {pics.length > 1 && (
          <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-1.5">
            {pics.map((s, k) => <span key={s + k} className={`h-1.5 rounded-full ${k === slide ? "w-5 bg-ink" : "w-1.5 bg-ink/25"}`} />)}
          </div>
        )}
      </div>

      {/* tablet & desktop */}
      <div className="max-md:hidden">
        <div className="relative aspect-[5/4] overflow-hidden rounded-[22px] border border-line bg-white">
          <div className="absolute inset-[8%]">
            {/* hidden on phones: "1vw" there means only a tiny file, so it can stay eager + preloaded for desktop */}
            <Image src={images[i]} alt={name} fill sizes="(max-width: 767px) 1vw, (min-width: 1024px) 600px, 60vw" preload={i === 0} loading="eager" fetchPriority="high" className="object-contain" />
          </div>
          <div className="absolute start-4 top-4 flex flex-col items-start gap-2">{badges}</div>
        </div>
        {images.length > 1 && (
          <div className="mt-3 grid grid-cols-4 gap-3">
            {pics.map((src, k) => (
              <button
                key={src + k}
                type="button"
                onClick={() => setI(k)}
                aria-label={t("Photo {n}", { n: k + 1 })}
                className={`relative aspect-[4/3] overflow-hidden rounded-xl border-2 bg-white ${k === i ? "border-orange" : "border-line"}`}
              >
                <Image src={src} alt="" fill sizes="140px" className="object-contain p-2" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
