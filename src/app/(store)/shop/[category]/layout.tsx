import { notFound } from "next/navigation";
import { categoryBySlug } from "@/lib/store";
import { getT } from "@/lib/i18n/server";

type Props = { children: React.ReactNode; params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props) {
  const [c, t] = await Promise.all([categoryBySlug((await params).category), getT()]);
  return { title: t(c?.name ?? "Shop") };
}

// The check sits here, above this folder's loading.tsx: an unknown or hidden category answers with a
// real 404 before the skeleton starts streaming (from inside the page the status would already be 200).
export default async function CategoryLayout({ children, params }: Props) {
  const cat = await categoryBySlug((await params).category);
  if (!cat || !cat.visible) notFound();
  return children;
}
