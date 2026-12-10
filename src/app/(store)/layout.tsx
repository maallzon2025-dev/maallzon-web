import { Header } from "@/components/store/Header";
import { Footer } from "@/components/store/Footer";
import { MobileTabBar } from "@/components/store/MobileTabBar";
import { cartDetails } from "@/lib/cart";
import { currentUser } from "@/lib/session";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [cart, user] = await Promise.all([cartDetails(), currentUser()]);
  return (
    <div className="pb-16 md:pb-0">
      <Header />
      <main className="min-h-[60vh]">{children}</main>
      <Footer />
      <MobileTabBar cartCount={cart.count} accountHref={user ? (user.role === "CUSTOMER" ? "/account" : "/admin") : "/signin"} />
    </div>
  );
}
