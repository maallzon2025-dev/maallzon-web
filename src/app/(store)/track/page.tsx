import { TrackForm } from "@/components/store/TrackForm";

export const metadata = { title: "Track your order" };

export default function TrackPage() {
  return (
    <div className="container-mz max-w-[560px] py-14">
      <p className="eyebrow">Track order</p>
      <h1 className="display mt-2 text-[44px]">Where&apos;s my order?</h1>
      <p className="mt-2 text-[14px] text-muted">Enter your order number and the phone or email you used at checkout.</p>
      <div className="card mt-6 p-6"><TrackForm /></div>
    </div>
  );
}
