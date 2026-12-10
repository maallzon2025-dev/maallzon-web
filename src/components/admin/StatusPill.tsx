const MAP: Record<string, [string, string, string]> = {
  PLACED: ["New", "bg-info-soft text-info", "bg-info"],
  CONFIRMED: ["Confirmed", "bg-[#EEEBE7] text-ink", "bg-ink"],
  PACKING: ["Packing", "bg-peach text-orange-deep", "bg-orange"],
  ON_THE_WAY: ["On the way", "bg-[#FFF3D6] text-[#9A6700]", "bg-[#F5A524]"],
  DELIVERED: ["Delivered", "bg-success-soft text-success", "bg-success"],
  CANCELLED: ["Cancelled", "bg-danger-soft text-danger", "bg-danger"],
  ACTIVE: ["Active", "bg-success-soft text-success", ""],
  DRAFT: ["Draft", "bg-[#EEEBE7] text-muted", ""],
  HIDDEN: ["Hidden", "bg-[#EEEBE7] text-muted", ""],
  OUT: ["Out of stock", "bg-danger-soft text-danger", ""],
  SCHEDULED: ["Scheduled", "bg-info-soft text-info", ""],
  EXPIRED: ["Expired", "bg-[#EEEBE7] text-muted", ""],
};

export function StatusPill({ status }: { status: string }) {
  const [label, cls, dot] = MAP[status] ?? [status, "bg-[#EEEBE7] text-muted", ""];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${cls}`}>
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />}
      {label}
    </span>
  );
}
