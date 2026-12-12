import { Check } from "lucide-react";
import { getT } from "@/lib/i18n/server";

export async function Steps({ current }: { current: 1 | 2 | 3 }) {
  const t = await getT();
  const steps = ["Cart", "Details & payment", "Confirmation"];
  return (
    <>
    {/* phones (design): three progress bars */}
    <ol className="grid grid-cols-3 gap-2 py-3 text-center text-[11px] md:hidden">
      {["Cart", "Details", "Done"].map((s, i) => {
        const n = i + 1;
        return (
          <li key={s}>
            <span className={`block h-1 rounded-full ${n < current ? "bg-success" : n === current ? "bg-orange" : "bg-line-2"}`} />
            <span className={`mt-1.5 block ${n < current ? "font-semibold text-success" : n === current ? "font-semibold" : "text-muted"}`}>{t(s)}</span>
          </li>
        );
      })}
    </ol>
    <ol className="flex flex-wrap items-center gap-3 py-5 text-[12px] max-md:hidden">
      {steps.map((s, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <li key={s} className="flex items-center gap-3">
            <span className="flex items-center gap-2">
              <span className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold ${done ? "bg-success text-white" : active ? "bg-ink text-white" : "border border-line-2 text-muted"}`}>
                {done ? <Check size={13} /> : n}
              </span>
              <span className={done ? "font-semibold text-success" : active ? "font-semibold" : "text-muted"}>{t(s)}</span>
            </span>
            {n < steps.length && <span className={`hidden h-px w-12 sm:block ${done ? "bg-success" : "bg-line-2"}`} />}
          </li>
        );
      })}
    </ol>
    </>
  );
}
