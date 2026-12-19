/**
 * A same-site path to go to after sign-in, or `fallback`. Rejects "//host", "/\host", "http://…",
 * backslashes and whitespace, so ?next= can't send people to another website.
 */
export function safeNext(v: unknown, fallback = "/account") {
  return typeof v === "string" && /^\/(?![/\\])/.test(v) && !/[\\\s]/.test(v) ? v : fallback;
}
