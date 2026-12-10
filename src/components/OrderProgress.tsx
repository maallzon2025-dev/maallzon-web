import { timeOf } from "@/lib/format";

const FLOW = ["CONFIRMED", "PACKING", "ON_THE_WAY", "DELIVERED"] as const;
const LABEL = { CONFIRMED: "Confirmed", PACKING: "Packing", ON_THE_WAY: "On the way", DELIVERED: "Delivered" };

export function OrderProgress({
  status, events, compact = false,
}: { status: string; events: { title: string; createdAt: Date }[]; compact?: boolean }) {
  if (status === "CANCELLED") return <p className="tag tag-danger">This order was cancelled</p>;
  const idx = status === "PLACED" ? -1 : FLOW.indexOf(status as (typeof FLOW)[number]);
  const when = (label: string) => events.find((e) => e.title.toLowerCase().includes(label.toLowerCase()))?.createdAt;
  return (
    <div className="grid grid-cols-4 gap-2">
      {FLOW.map((s, i) => {
        const done = i < idx || (i === idx && s === "DELIVERED");
        const current = i === idx && s !== "DELIVERED";
        const at = when(LABEL[s]) ?? (s === "CONFIRMED" ? when("confirmed") : undefined);
        return (
          <div key={s}>
            <div className={`h-1.5 rounded-full ${done ? "bg-success" : current ? "bg-orange" : "bg-[#EEE6DE]"}`} />
            <p className={`mt-2 text-[12px] font-semibold ${done ? "text-success" : current ? "text-ink" : "text-muted"}`}>{LABEL[s]}</p>
            {!compact && (
              <p className="text-[11px] text-muted">
                {at ? timeOf(at) : current ? "In progress" : s === "DELIVERED" ? "Expected soon" : "—"}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
