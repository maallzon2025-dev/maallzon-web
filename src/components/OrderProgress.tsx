import { dateTime } from "@/lib/format";
import type { T } from "@/lib/i18n";

const FLOW = ["CONFIRMED", "PACKING", "ON_THE_WAY", "DELIVERED"] as const;
const LABEL = { CONFIRMED: "Confirmed", PACKING: "Packing", ON_THE_WAY: "On the way", DELIVERED: "Delivered" };

export function OrderProgress({
  status, events, compact = false, lang, t = (x) => x,
}: { status: string; events: { title: string; createdAt: Date }[]; compact?: boolean; lang?: string; /** store pages pass their translator; the admin stays English */ t?: T }) {
  if (status === "CANCELLED") return <p className="tag tag-danger">{t("This order was cancelled")}</p>;
  const idx = status === "PLACED" ? -1 : FLOW.indexOf(status as (typeof FLOW)[number]);
  // the newest matching event: after an undone step the same one can appear twice
  const when = (label: string) => events.filter((e) => e.title.toLowerCase().includes(label.toLowerCase()) && !e.title.startsWith("Step undone")).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]?.createdAt;
  return (
    <div className="grid grid-cols-4 gap-2">
      {FLOW.map((s, i) => {
        const done = i < idx || (i === idx && s === "DELIVERED");
        const current = i === idx && s !== "DELIVERED";
        const at = i <= idx ? when(LABEL[s]) : undefined;
        return (
          <div key={s}>
            <div className={`h-1.5 rounded-full ${done ? "bg-success" : current ? "bg-orange" : "bg-[#EEE6DE]"}`} />
            <p className={`mt-2 text-[12px] font-semibold ${done ? "text-success" : current ? "text-ink" : "text-muted"}`}>{t(LABEL[s])}</p>
            {!compact && (
              <p className="text-[11px] text-muted">
                {at ? dateTime(at, lang) : current ? t("In progress") : s === "DELIVERED" ? t("Expected soon") : "—"}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
