"use client";

import { useLinkStatus } from "next/link";

/**
 * Put inside a <Link>: after a tap it lays a light veil with a spinner over the link's box
 * until the next page starts showing (skipped when the page was already prefetched).
 * The box is the nearest positioned ancestor, so give the card `relative`.
 */
export function LinkPending() {
  const { pending } = useLinkStatus();
  return <span aria-hidden className={`link-pending ${pending ? "is-pending" : ""}`} />;
}
