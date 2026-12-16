import "server-only";
import path from "node:path";

export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set to a value of at least 32 characters.");
  }
  return secret;
}

export function getAppUrl(): string {
  return (process.env.APP_URL?.trim() || "http://localhost:3000").replace(/\/+$/, "");
}

export function getStorageDir(): string {
  return process.env.STORAGE_DIR?.trim() || path.join(/*turbopackIgnore: true*/ process.cwd(), "storage");
}

export function getContactEmail(): string | null {
  return process.env.CONTACT_EMAIL?.trim() || null;
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}
