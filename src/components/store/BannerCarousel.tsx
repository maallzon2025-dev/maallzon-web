"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export type Slide = { id: string; eyebrow: string | null; title: string; href: string; linkLabel: string; image: string; theme: string };

const THEME: Record<string, string> = {
  orange: "bg-orange text-white",
  dark: "bg-ink text-white",
  peach: "bg-peach text-ink",
};

/** Phone home banner (design: one compact slide at a time, swipe or auto-advance, dots). */
export function BannerCarousel({ slides }: { slides: Slide[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  // which slide is in view
  function onScroll() {
    const el = track.current;
    if (el) setActive(Math.round(Math.abs(el.scrollLeft) / el.clientWidth)); // scrollLeft is negative in RTL
  }

  // auto-advance every 5 s; pauses while the user touches the banner
  useEffect(() => {
    if (slides.length < 2) return;
    let paused = false;
    const el = track.current;
    const stop = () => { paused = true; };
    const go = () => { paused = false; };
    el?.addEventListener("touchstart", stop, { passive: true });
    el?.addEventListener("touchend", go);
    const t = setInterval(() => {
      if (paused || !el) return;
      const next = (Math.round(Math.abs(el.scrollLeft) / el.clientWidth) + 1) % slides.length;
      const dir = getComputedStyle(el).direction === "rtl" ? -1 : 1;
      el.scrollTo({ left: dir * next * el.clientWidth, behavior: "smooth" });
    }, 5000);
    return () => { clearInterval(t); el?.removeEventListener("touchstart", stop); el?.removeEventListener("touchend", go); };
  }, [slides.length]);

  if (!slides.length) return null;
  return (
    <div className="relative">
      <div ref={track} onScroll={onScroll} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-[20px]">
        {slides.map((s, i) => (
          <Link key={s.id} href={s.href} className={`relative flex h-[160px] w-full shrink-0 snap-start items-center overflow-hidden px-4 ${THEME[s.theme] ?? THEME.orange}`}>
            <div className="relative z-10 max-w-[58%]">
              {s.eyebrow && <p className={`text-[10px] font-bold tracking-[0.14em] uppercase ${s.theme === "dark" ? "text-volt" : s.theme === "peach" ? "text-orange-deep" : "text-white/85"}`}><bdi>{s.eyebrow}</bdi></p>}
              <p className="display mt-1 text-[25px] leading-[0.95]">
                {s.title.split("\n").map((l, k) => <bdi key={k} className="block rtl:text-right">{l}</bdi>)}
              </p>
              <span className={`mt-3 inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[12px] font-semibold ${s.theme === "dark" ? "bg-orange text-white" : "bg-ink text-white"}`}>
                <bdi>{s.linkLabel}</bdi> <ArrowRight size={13} className="flip-rtl" />
              </span>
            </div>
            <Image src={s.image} alt="" width={300} height={240} priority={i === 0} className="absolute bottom-0 end-0 h-[94%] w-auto max-w-[55%] object-contain object-right-bottom" />
          </Link>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="pointer-events-none absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1.5">
          {slides.map((s, i) => {
            const onLight = slides[active]?.theme === "peach";
            return <span key={s.id} className={`h-1.5 rounded-full transition-all ${i === active ? `w-5 ${onLight ? "bg-ink" : "bg-white"}` : `w-1.5 ${onLight ? "bg-ink/30" : "bg-white/55"}`}`} />;
          })}
        </div>
      )}
    </div>
  );
}
