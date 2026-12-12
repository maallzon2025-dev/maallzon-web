import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser, STAFF_ROLES } from "@/lib/session";
import { SignInForm } from "@/components/store/AuthForms";
import { LocaleProvider } from "@/components/LocaleProvider";

export const metadata = { title: "Admin sign in" };

export default async function AdminLogin() {
  const user = await currentUser();
  if (user && STAFF_ROLES.includes(user.role)) redirect("/admin");
  return (
    // the admin always stays in English
    <LocaleProvider value={{ lang: "en", cur: "AED", rate: 3.6725, symbol: "AED " }}>
    <div lang="en" dir="ltr" className="admin-ltr relative grid min-h-screen place-items-center overflow-hidden bg-ink p-5">
      <div className="pointer-events-none absolute -left-40 -top-24 h-[520px] w-[520px] rounded-full bg-[#4a2610]/70" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-[480px] w-[480px] rounded-full border-[70px] border-[#4a2610]/70" />
      <div className="relative w-full max-w-[400px] rounded-[22px] bg-white p-7 shadow-2xl">
        <div className="flex items-center gap-2.5">
          <Image src="/brand/logo-mark.png" alt="" width={30} height={37} />
          <span className="leading-none"><span className="display block text-[22px]">Maallzon</span><span className="text-[9px] font-bold tracking-[0.2em] text-orange uppercase">Admin panel</span></span>
        </div>
        <h1 className="mt-5 text-[22px] font-bold">Sign in to manage the store</h1>
        <p className="mb-5 text-[12px] text-muted">For staff only. Customers sign in on the store.</p>
        <SignInForm staff />
        <p className="mt-4 text-center"><Link href="/" className="text-[12px] font-semibold text-orange-deep">← Back to the store</Link></p>
      </div>
    </div>
    </LocaleProvider>
  );
}
