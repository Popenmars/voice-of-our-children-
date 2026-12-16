import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

export const ANON_COOKIE = "voc_anon_access";
const MAX_TOKENS = 5;
const COOKIE_MAX_AGE = 60 * 60 * 24 * 180;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function generateAnonymousToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashAnonymousToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isValidAnonymousToken(token: string): boolean {
  return TOKEN_PATTERN.test(token);
}

export async function getAnonymousTokens(): Promise<string[]> {
  const raw = (await cookies()).get(ANON_COOKIE)?.value;
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (value): value is string => typeof value === "string" && isValidAnonymousToken(value),
    );
  } catch {
    return [];
  }
}

export async function getAnonymousTokenHashes(): Promise<string[]> {
  const tokens = await getAnonymousTokens();
  return tokens.map(hashAnonymousToken);
}

export async function addAnonymousToken(token: string): Promise<void> {
  const existing = await getAnonymousTokens();
  const next = [token, ...existing.filter((value) => value !== token)].slice(0, MAX_TOKENS);
  const cookieStore = await cookies();
  cookieStore.set(ANON_COOKIE, JSON.stringify(next), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
}

export async function findAnonymousTokenForHash(storedHash: string | null): Promise<string | null> {
  if (!storedHash) return null;
  const tokens = await getAnonymousTokens();
  for (const token of tokens) {
    if (hashAnonymousToken(token) === storedHash) return token;
  }
  return null;
}
