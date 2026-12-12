import Link from "next/link";
import { Logo } from "@/components/Logo";
import { getT } from "@/lib/i18n/server";

export default async function NotFound() {
  const t = await getT();
  return (
    <div className="grid min-h-screen place-items-center bg-cream p-6 text-center">
      <div>
        <div className="flex justify-center"><Logo /></div>
        <h1 className="display mt-8 text-[72px] text-orange">404</h1>
        <p className="display text-[32px]">{t("Page not found")}</p>
        <p className="mt-2 text-muted">{t("This page ran out of energy.")}</p>
        <Link href="/" className="btn btn-primary mt-6">{t("Back to the shop")}</Link>
      </div>
    </div>
  );
}
