import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { notFound } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "@/lib/db";
import { getAuthSecret } from "@/lib/env";

export const SESSION_COOKIE = "voc_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export type SessionRole = "USER" | "ADMIN" | "SUPER_ADMIN";

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
  role: SessionRole;
  status: "ACTIVE" | "SUSPENDED" | "DELETED";
};

async function getSigningKey(): Promise<Uint8Array> {
  return new TextEncoder().encode(getAuthSecret());
}

export async function createSessionToken(user: {
  id: string;
  role: SessionRole;
  sessionVersion: number;
}): Promise<string> {
  return new SignJWT({ role: user.role, sv: user.sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(await getSigningKey());
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export const getSession = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, await getSigningKey(), {
      algorithms: ["HS256"],
    });
    if (!payload.sub || typeof payload.sv !== "number") return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        sessionVersion: true,
        deletedAt: true,
      },
    });

    if (!user || user.status !== "ACTIVE" || user.deletedAt) return null;
    if (payload.sv !== user.sessionVersion) return null;

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
    };
  } catch {
    return null;
  }
});

export async function requireUser(nextPath?: string): Promise<SessionUser> {
  const user = await getSession();
  if (!user) {
    redirect(`/login${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`);
  }
  return user;
}

export function isAdminRole(role: SessionRole): boolean {
  return role === "ADMIN" || role === "SUPER_ADMIN";
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) {
    redirect("/login?next=/admin");
  }
  if (!isAdminRole(user.role)) {
    notFound();
  }
  return user;
}
