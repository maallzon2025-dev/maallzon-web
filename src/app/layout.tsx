import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-inter" });
const barlow = Barlow_Condensed({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-barlow" });

export const metadata: Metadata = {
  title: { default: "Maallzon — Energy drinks, snacks & everyday treats", template: "%s — Maallzon" },
  description: "Energy drinks, chips, sweets and everyday snacks — delivered fast to your door.",
};

export const viewport: Viewport = { themeColor: "#E75A02" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${barlow.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
