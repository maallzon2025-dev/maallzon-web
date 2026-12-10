import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/store/AuthShell";
import { SignInForm } from "@/components/store/AuthForms";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await currentUser()) redirect(next?.startsWith("/") ? next : "/account");
  return (
    <AuthShell
      side={<>Welcome<br />back.</>}
      title="Sign in"
      subtitle={<>New to Maallzon? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-orange-deep underline">Create an account</Link></>}
    >
      <SignInForm next={next} />
      <div className="my-5 flex items-center gap-3 text-[11px] text-muted"><span className="h-px flex-1 bg-line-2" />or<span className="h-px flex-1 bg-line-2" /></div>
      <Link href="/cart" className="btn btn-outline h-12 w-full">Continue as guest</Link>
      <p className="mt-5 text-center text-[11px] text-muted">Protected by secure encryption. By signing in you accept our <Link href="/about#terms" className="text-orange-deep underline">Terms</Link>.</p>
    </AuthShell>
  );
}
