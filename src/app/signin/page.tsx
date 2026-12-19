import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/store/AuthShell";
import { SignInForm } from "@/components/store/AuthForms";
import { currentUser } from "@/lib/session";
import { getT } from "@/lib/i18n/server";
import { safeNext } from "@/lib/safe-next";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Sign in") };
}

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const raw = (await searchParams).next;
  const next = raw ? safeNext(raw, "") || undefined : undefined;
  if (await currentUser()) redirect(safeNext(next));
  const t = await getT();
  return (
    <AuthShell
      side={<>{t("Welcome")}<br />{t("back.")}</>}
      title={t("Sign in")}
      subtitle={<>{t("New to Maallzon?")} <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-orange-deep underline">{t("Create an account")}</Link></>}
    >
      <SignInForm next={next} />
      <div className="my-5 flex items-center gap-3 text-[11px] text-muted"><span className="h-px flex-1 bg-line-2" />{t("or")}<span className="h-px flex-1 bg-line-2" /></div>
      <Link href="/cart" className="btn btn-outline h-12 w-full">{t("Continue as guest")}</Link>
      <p className="mt-5 text-center text-[11px] text-muted">{t("Protected by secure encryption. By signing in you accept our")} <Link href="/terms" className="text-orange-deep underline">{t("Terms")}</Link>.</p>
    </AuthShell>
  );
}
