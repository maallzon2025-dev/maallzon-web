import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/store/AuthShell";
import { RegisterForm } from "@/components/store/AuthForms";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Create account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await currentUser()) redirect("/account");
  return (
    <AuthShell
      dark
      side={<>Join the<br /><em>energy club.</em></>}
      perks={["Faster checkout with saved details", "Track every order live", "Save favourites and reorder in one tap", "Member-only prices and early drops"]}
      title="Create account"
      subtitle={<>Already a member? <Link href="/signin" className="font-semibold text-orange-deep underline">Sign in</Link></>}
    >
      <RegisterForm next={next} />
      <p className="mt-5 text-center"><Link href="/" className="text-[12px] font-semibold text-orange-deep">← Back to shop</Link></p>
    </AuthShell>
  );
}
