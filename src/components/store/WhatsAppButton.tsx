"use client";

import { usePathname } from "next/navigation";
import { useT } from "@/components/LocaleProvider";

/** wa.me wants the number in international form, digits only. Local UAE numbers (05x...) get 971 in front. */
function waNumber(phone: string) {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0") && d.length === 10) d = "971" + d.slice(1);
  return d;
}

/** Floating WhatsApp chat button. Shown only when a phone number is set in Admin → Settings. */
export function WhatsAppButton({ phone }: { phone: string }) {
  const t = useT();
  const path = usePathname();
  const number = waNumber(phone);
  if (number.length < 8 || path.startsWith("/checkout")) return null;
  // on phones, sit above whatever fixed bar the page has at the bottom
  const phoneOffset = path.startsWith("/product/")
    ? "bottom-[calc(96px+env(safe-area-inset-bottom))]"
    : path === "/cart"
      ? "bottom-[calc(150px+env(safe-area-inset-bottom))]"
      : "bottom-[calc(76px+env(safe-area-inset-bottom))]";
  const label = t("Chat with us on WhatsApp");
  return (
    <a
      href={`https://wa.me/${number}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className={`fixed end-4 z-50 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/20 transition hover:scale-105 hover:bg-[#1ebe5b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366] md:bottom-6 md:end-6 ${phoneOffset}`}
    >
      <svg viewBox="0 0 32 32" width="30" height="30" fill="currentColor" aria-hidden="true">
        <path d="M16.004 3C8.82 3 3.003 8.817 3.003 16c0 2.29.6 4.528 1.74 6.5L3 29l6.68-1.71A12.95 12.95 0 0 0 16.004 29C23.186 29 29 23.183 29 16S23.186 3 16.004 3Zm0 23.64a10.6 10.6 0 0 1-5.41-1.48l-.39-.23-3.96 1.02 1.06-3.86-.25-.4A10.62 10.62 0 0 1 5.37 16c0-5.86 4.77-10.63 10.634-10.63 5.86 0 10.626 4.77 10.626 10.63 0 5.86-4.766 10.64-10.626 10.64Zm5.83-7.96c-.32-.16-1.89-.93-2.18-1.04-.29-.1-.5-.16-.72.16-.21.32-.83 1.04-1.01 1.25-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.78-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.1-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66s1.14 3.09 1.3 3.3c.16.21 2.25 3.43 5.45 4.81.76.33 1.35.52 1.81.67.76.24 1.46.21 2.01.13.61-.09 1.89-.77 2.15-1.52.27-.75.27-1.39.19-1.52-.08-.13-.29-.21-.61-.37Z" />
      </svg>
    </a>
  );
}
