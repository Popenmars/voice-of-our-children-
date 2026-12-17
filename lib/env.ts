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

export type CloudinaryConfig = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
};

export function getCloudinaryConfig(): CloudinaryConfig | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

export function getCloudinaryFolder(): string {
  const raw = process.env.CLOUDINARY_FOLDER?.trim() || "voice-of-our-children";
  const cleaned = raw.replace(/[^A-Za-z0-9/_-]/g, "").replace(/^\/+|\/+$/g, "");
  return cleaned || "voice-of-our-children";
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}
