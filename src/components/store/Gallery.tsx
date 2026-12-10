"use client";

import { useState } from "react";
import Image from "next/image";

export function Gallery({ images, tint, name, badges }: { images: string[]; tint: string; name: string; badges: React.ReactNode }) {
  const [i, setI] = useState(0);
  const thumbsBg = [tint, "#FFFFFF", tint, "#1C1712"];
  return (
    <div>
      <div className="relative grid aspect-[5/4] place-items-center overflow-hidden rounded-[22px]" style={{ background: tint }}>
        <div className="absolute h-[62%] w-[62%] rounded-full bg-[#FFD9B8]/70" />
        <Image src={images[i]} alt={name} width={900} height={760} priority className="relative h-[88%] w-auto object-contain" />
        <div className="absolute left-4 top-4 flex flex-col items-start gap-2">{badges}</div>
      </div>
      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-3">
          {images.slice(0, 4).map((src, k) => (
            <button
              key={src + k}
              type="button"
              onClick={() => setI(k)}
              aria-label={`Photo ${k + 1}`}
              className={`grid aspect-[4/3] place-items-center rounded-xl border-2 ${k === i ? "border-orange" : "border-transparent"}`}
              style={{ background: thumbsBg[k % 4] }}
            >
              <Image src={src} alt="" width={160} height={120} className="h-[80%] w-auto object-contain" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
