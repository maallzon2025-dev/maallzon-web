import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-cream p-6 text-center">
      <div>
        <div className="flex justify-center"><Logo /></div>
        <h1 className="display mt-8 text-[72px] text-orange">404</h1>
        <p className="display text-[32px]">Page not found</p>
        <p className="mt-2 text-muted">This page ran out of energy.</p>
        <Link href="/" className="btn btn-primary mt-6">Back to the shop</Link>
      </div>
    </div>
  );
}
