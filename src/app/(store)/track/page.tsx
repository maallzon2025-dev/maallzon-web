import { TrackForm } from "@/components/store/TrackForm";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Track your order") };
}

export default async function TrackPage() {
  const t = await getT();
  return (
    <div className="container-mz max-w-[560px] py-14">
      <p className="eyebrow">{t("Track order")}</p>
      <h1 className="display mt-2 text-[44px]">{t("Where's my order?")}</h1>
      <p className="mt-2 text-[14px] text-muted">{t("Enter your order number and the phone or email you used at checkout.")}</p>
      <div className="card mt-6 p-6"><TrackForm /></div>
    </div>
  );
}
