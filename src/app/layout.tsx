import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Cairo, Inter } from "next/font/google";
import { getLocale } from "@/lib/i18n/server";
import { LocaleProvider } from "@/components/LocaleProvider";
import { NavTracker } from "@/components/NavTracker";
import "./globals.css";

// only the latin files are preloaded; the other scripts still load on demand when a page needs them
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const barlow = Barlow_Condensed({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-barlow" });
// the same font without its Arial-based fallback, which would also draw the Arabic letters of a heading
const barlowAr = Barlow_Condensed({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-barlow-ar", preload: false, adjustFontFallback: false });
// Arabic store-front text (headings and body)
// not preloaded: only Arabic pages use it, so English shoppers don't download it
const cairo = Cairo({ subsets: ["arabic", "latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-ar", preload: false });

export const metadata: Metadata = {
  title: { default: "Maallzon — Energy drinks, snacks & everyday treats", template: "%s — Maallzon" },
  description: "Energy drinks, chips, sweets and everyday snacks — delivered fast to your door.",
};

export const viewport: Viewport = { themeColor: "#E75A02" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return (
    <html lang={locale.lang} dir={locale.lang === "ar" ? "rtl" : "ltr"} className={`${inter.variable} ${barlow.variable} ${barlowAr.variable} ${cairo.variable}`}>
      <body className="min-h-screen antialiased">
        <LocaleProvider value={locale}>{children}</LocaleProvider>
        <NavTracker />
      </body>
    </html>
  );
}
