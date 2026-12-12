"use client";

import { useEffect, useRef } from "react";

/** Filters box: always open on desktop, collapsed behind a "Filters" header on phones. */
export function FilterPanel({ children, active }: { children: React.ReactNode; active: number }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => { if (ref.current) ref.current.open = mq.matches; };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return (
    <details ref={ref} id="filters" className="card group self-start max-lg:fixed max-lg:inset-0 max-lg:z-50 max-lg:h-dvh max-lg:overflow-y-auto max-lg:!rounded-none max-lg:!border-0 max-lg:[&:not([open])]:hidden" data-active={active} open>
      {children}
    </details>
  );
}
