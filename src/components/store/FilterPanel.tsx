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
    <details ref={ref} className="card group self-start" data-active={active} open>
      {children}
    </details>
  );
}
