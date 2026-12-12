import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Cairo, Inter } from "next/font/google";
import { getLocale } from "@/lib/i18n/server";
import { LocaleProvider } from "@/components/LocaleProvider";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-inter" });
const barlow = Barlow_Condensed({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-barlow" });
// Arabic store-front text (headings and body)
const cairo = Cairo({ subsets: ["arabic", "latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-ar" });

export const metadata: Metadata = {
  title: { default: "Maallzon — Energy drinks, snacks & everyday treats", template: "%s — Maallzon" },
  description: "Energy drinks, chips, sweets and everyday snacks — delivered fast to your door.",
};

export const viewport: Viewport = { themeColor: "#E75A02" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return (
    <html lang={locale.lang} dir={locale.lang === "ar" ? "rtl" : "ltr"} className={`${inter.variable} ${barlow.variable} ${cairo.variable}`}>
      <body className="min-h-screen antialiased">
        <LocaleProvider value={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
