"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronLeft, Share2 } from "lucide-react";
import { FavButton } from "./CardButtons";
import { useT } from "@/components/LocaleProvider";

export function Gallery({ images, tint, name, badges, productId, fav }: { images: string[]; tint: string; name: string; badges: React.ReactNode; productId: string; fav: boolean }) {
  const t = useT();
  const [i, setI] = useState(0);
  const [slide, setSlide] = useState(0);
  const router = useRouter();
  const thumbsBg = [tint, "#FFFFFF", tint, "#1C1712"];
  const pics = images.slice(0, 4);

  function back() {
    if (window.history.length > 1 && document.referrer.startsWith(window.location.origin)) router.back();
    else router.push("/shop");
  }
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: name, url });
      else await navigator.clipboard.writeText(url);
    } catch { /* cancelled */ }
  }

  return (
    <div>
      {/* phones (design): full-width swipeable photos with back / share / favourite on top */}
      <div className="relative -mx-4 md:hidden" style={{ background: tint }}>
        <div
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
          onScroll={(e) => setSlide(Math.round(Math.abs(e.currentTarget.scrollLeft) / e.currentTarget.clientWidth))}
        >
          {pics.map((src, k) => (
            <div key={src + k} className="relative aspect-square w-full shrink-0 snap-start">
              <div className="absolute inset-0 m-auto h-[60%] w-[60%] rounded-full bg-[#FFD9B8]/70" />
              {/* flush with the top edge, so photos cropped at the top don't show a cut */}
              <div className="absolute inset-x-[6%] bottom-[7%] top-0">
                <Image src={src} alt={k === 0 ? name : ""} fill sizes="100vw" priority={k === 0} className="object-contain object-top" />
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={back} aria-label={t("Back")} className="absolute start-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white shadow-sm"><ChevronLeft size={22} className="flip-rtl" /></button>
        <div className="absolute end-4 top-4 flex gap-2">
          <button type="button" onClick={share} aria-label={t("Share")} className="grid h-10 w-10 place-items-center rounded-full bg-white shadow-sm"><Share2 size={18} /></button>
          <FavButton id={productId} active={fav} />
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
        <div className="relative aspect-[5/4] overflow-hidden rounded-[22px]" style={{ background: tint }}>
          <div className="absolute inset-0 m-auto h-[62%] w-[62%] rounded-full bg-[#FFD9B8]/70" />
          <div className="absolute inset-x-[8%] bottom-[5%] top-0">
            <Image src={images[i]} alt={name} fill sizes="(min-width: 1024px) 600px, 60vw" priority className="object-contain object-top" />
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
                className={`grid aspect-[4/3] place-items-center rounded-xl border-2 ${k === i ? "border-orange" : "border-transparent"}`}
                style={{ background: thumbsBg[k % 4] }}
              >
                <Image src={src} alt="" width={160} height={120} className="h-[80%] w-auto object-contain" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
