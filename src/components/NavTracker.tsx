"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const KEY = "mz_inapp";

/**
 * Remembers, for this tab, that the shopper has moved between pages of the store since the page was
 * opened, so the app-style "Back" buttons can go back instead of jumping to a fixed page.
 * (document.referrer does not change on in-app navigations, so it can't tell.)
 */
export function NavTracker() {
  const path = usePathname();
  const first = useRef<string | null>(null);
  useEffect(() => {
    try {
      if (first.current === null) {
        // a freshly opened page: nothing of ours to go back to yet
        first.current = path;
        sessionStorage.removeItem(KEY);
      } else if (path !== first.current) {
        sessionStorage.setItem(KEY, "1");
      }
    } catch { /* storage blocked: Back falls back to the referrer check */ }
  }, [path]);
  return null;
}

/** True when "Back" would stay inside the store. */
export function canGoBack() {
  if (window.history.length <= 1) return false;
  if (document.referrer.startsWith(window.location.origin)) return true;
  try { return sessionStorage.getItem(KEY) === "1"; } catch { return false; }
}
