import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { cache } from "react";
import { db } from "./db";

const COOKIE = "mz_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function key() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET is missing or too short in .env");
  return new TextEncoder().encode(s);
}

/** Signs the user in. `remember` false = the cookie ends when the browser closes (and the token after 1 day). */
export async function createSession(userId: string, remember = true) {
  const { sessionVersion } = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { sessionVersion: true } });
  const token = await new SignJWT({ uid: userId, v: sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(remember ? `${MAX_AGE}s` : "1d")
    .sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    ...(remember ? { maxAge: MAX_AGE } : {}),
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

/** The signed-in user (any role), or null. Cached per request. */
export const currentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    const uid = payload.uid as string;
    const user = await db.user.findUnique({
      where: { id: uid },
      select: { id: true, name: true, email: true, phone: true, role: true, priceDropAlerts: true, createdAt: true, sessionVersion: true },
    });
    // a token issued before the last password change / staff removal is no longer valid
    if (!user || (payload.v ?? 0) !== user.sessionVersion) return null;
    return { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, priceDropAlerts: user.priceDropAlerts, createdAt: user.createdAt };
  } catch {
    return null;
  }
});

export const STAFF_ROLES = ["OWNER", "MANAGER", "COURIER"];
