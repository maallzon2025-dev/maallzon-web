import { Header } from "@/components/store/Header";
import { Footer } from "@/components/store/Footer";
import { MobileTabBar } from "@/components/store/MobileTabBar";
import { FooterGate } from "@/components/store/PhoneChrome";
import { cartDetails } from "@/lib/cart";
import { currentUser } from "@/lib/session";
import { getSettings } from "@/lib/store";
import { WhatsAppButton } from "@/components/store/WhatsAppButton";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [cart, user, settings] = await Promise.all([cartDetails(), currentUser(), getSettings()]);
  return (
    <div className="pb-16 md:pb-0">
      <Header />
      <main className="min-h-[60vh]">{children}</main>
      <FooterGate><Footer /></FooterGate>
      <WhatsAppButton phone={settings.phone} />
      <MobileTabBar cartCount={cart.count} accountHref={user ? "/account" : "/signin"} />
    </div>
  );
}
