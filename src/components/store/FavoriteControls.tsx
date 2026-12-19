"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Share2, ShoppingBag } from "lucide-react";
import { addAllFavoritesToCart } from "@/app/actions/cart";
import { useT } from "@/components/LocaleProvider";

export function ShareButton({ ids }: { ids: string[] }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        const url = `${location.origin}/favorites?ids=${ids.join(",")}`;
        try {
          if (navigator.share) await navigator.share({ title: t("My Maallzon favorites"), url });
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
      <Share2 size={15} /> {copied ? t("Link copied") : t("Share list")}
    </button>
  );
}

export function AddAllButton() {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState("");
  return (
    <span className="flex items-center gap-2">
      <button
        disabled={pending}
        onClick={() => start(async () => {
          const r = await addAllFavoritesToCart();
          if (!r.added) return setNote(t("Nothing could be added: these items are sold out or already in your cart."));
          router.push("/cart");
        })}
        className="btn btn-primary"
      >
        <ShoppingBag size={15} /> {t("Add all to cart")}
      </button>
      {note && <span role="status" className="max-w-[220px] text-[12px] text-danger">{note}</span>}
    </span>
  );
}
