"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const KEY = "mz_inapp";
let landing: string | null = null;

/**
 * Notes, for browsers without the Navigation API, that the shopper has moved between pages of the
 * store since this page was opened (document.referrer does not change on in-app navigations).
 */
export function NavTracker() {
  const path = usePathname();
  const first = useRef<string | null>(null);
  useEffect(() => {
    try {
      if (first.current === null) {
        // a freshly opened page: nothing of ours to go back to yet
        first.current = path;
        landing = path;
        sessionStorage.removeItem(KEY);
      } else if (path !== first.current) {
        sessionStorage.setItem(KEY, "1");
      }
    } catch { /* storage blocked: Back falls back to the referrer check */ }
  }, [path]);
  return null;
}

type NavigationLike = { currentEntry?: { index: number } | null };

/** True when the app-style "Back" button would stay inside the store. */
export function canGoBack() {
  // Navigation API: its entries are only this site's pages next to the current one,
  // so "an entry before this one" means Back stays in the store
  const nav = (window as unknown as { navigation?: NavigationLike }).navigation;
  if (nav?.currentEntry && typeof nav.currentEntry.index === "number") return nav.currentEntry.index > 0;
  if (window.history.length <= 1) return false;
  if (document.referrer.startsWith(window.location.origin)) return true;
  // older browsers: we moved inside the store, and this is not the page the shopper landed on
  try { return sessionStorage.getItem(KEY) === "1" && window.location.pathname !== landing; } catch { return false; }
}
