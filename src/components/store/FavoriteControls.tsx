"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Share2, ShoppingBag } from "lucide-react";
import { addAllFavoritesToCart } from "@/app/actions/cart";
import { setPriceAlerts } from "@/app/actions/profile";

export function ShareButton({ ids }: { ids: string[] }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        const url = `${location.origin}/favorites?ids=${ids.join(",")}`;
        try {
          if (navigator.share) await navigator.share({ title: "My Maallzon favorites", url });
          else {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }
        } catch {
          /* user cancelled */
        }
      }}
      className="btn btn-ghost"
    >
      <Share2 size={15} /> {copied ? "Link copied" : "Share list"}
    </button>
  );
}

export function AddAllButton() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button disabled={pending} onClick={() => start(async () => { await addAllFavoritesToCart(); router.push("/cart"); })} className="btn btn-primary">
      <ShoppingBag size={15} /> Add all to cart
    </button>
  );
}

export function AlertsToggle({ on }: { on: boolean }) {
  const [value, setValue] = useState(on);
  const [, start] = useTransition();
  return (
    <button
      role="switch"
      aria-checked={value}
      onClick={() => { const v = !value; setValue(v); start(() => setPriceAlerts(v)); }}
      className="flex items-center gap-2 text-[13px] font-semibold"
    >
      <span className={`relative h-6 w-11 rounded-full transition-colors ${value ? "bg-success" : "bg-line-2"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${value ? "start-[22px]" : "start-0.5"}`} />
      </span>
      {value ? "On" : "Off"}
    </button>
  );
}
