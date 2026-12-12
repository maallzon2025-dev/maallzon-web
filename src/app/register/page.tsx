import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/store/AuthShell";
import { RegisterForm } from "@/components/store/AuthForms";
import { currentUser } from "@/lib/session";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Create account") };
}

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await currentUser()) redirect("/account");
  const t = await getT();
  return (
    <AuthShell
      dark
      side={<>{t("Join the")}<br /><em>{t("energy club.")}</em></>}
      perks={["Faster checkout with saved details", "Track every order live", "Save favourites and reorder in one tap", "Member-only prices and early drops"].map((p) => t(p))}
      title={t("Create account")}
      subtitle={<>{t("Already a member?")} <Link href="/signin" className="font-semibold text-orange-deep underline">{t("Sign in")}</Link></>}
    >
      <RegisterForm next={next} />
      <p className="mt-5 text-center"><Link href="/" className="text-[12px] font-semibold text-orange-deep"><span className="inline-block flip-rtl">←</span> {t("Back to shop")}</Link></p>
    </AuthShell>
  );
}
