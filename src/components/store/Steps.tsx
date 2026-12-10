import { Check } from "lucide-react";

export function Steps({ current }: { current: 1 | 2 | 3 }) {
  const steps = ["Cart", "Delivery & payment", "Confirmation"];
  return (
    <ol className="flex flex-wrap items-center gap-3 py-5 text-[12px]">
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
              <span className={done ? "font-semibold text-success" : active ? "font-semibold" : "text-muted"}>{s}</span>
            </span>
            {n < steps.length && <span className={`hidden h-px w-12 sm:block ${done ? "bg-success" : "bg-line-2"}`} />}
          </li>
        );
      })}
    </ol>
  );
}
