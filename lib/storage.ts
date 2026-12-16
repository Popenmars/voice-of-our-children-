import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { getAuthSecret, getStorageDir } from "@/lib/env";

const STORAGE_KEY_PATTERN = /^[a-f0-9-]{36}\.[a-z0-9]{2,5}$/i;

export async function saveUpload(buffer: Buffer, extension: string): Promise<string> {
  const dir = getStorageDir();
  await mkdir(dir, { recursive: true });
  const key = `${randomUUID()}.${extension}`;
  await writeFile(path.join(/*turbopackIgnore: true*/ dir, key), buffer, { flag: "wx", mode: 0o600 });
  return key;
}

export function resolveStoragePath(key: string): string {
  if (!STORAGE_KEY_PATTERN.test(key)) {
    throw new Error("Invalid storage key.");
  }
  const base = path.resolve(getStorageDir());
  const full = path.resolve(base, key);
  if (!full.startsWith(`${base}${path.sep}`)) {
    throw new Error("Invalid storage path.");
  }
  return full;
}

export async function readUpload(key: string): Promise<Buffer> {
  return readFile(resolveStoragePath(key));
}

export async function deleteUpload(key: string): Promise<void> {
  try {
    await unlink(resolveStoragePath(key));
  } catch {
    // file already removed
  }
}

function signPayload(payload: string): string {
  return createHmac("sha256", getAuthSecret()).update(payload).digest("base64url");
}

export function signAttachmentUrl(attachmentId: string, ttlSeconds = 60 * 60 * 2): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = signPayload(`attachment:${attachmentId}:${exp}`);
  return `/api/attachments/${attachmentId}?exp=${exp}&sig=${sig}`;
}

export function verifyAttachmentSignature(
  attachmentId: string,
  exp: string | null,
  sig: string | null,
): boolean {
  if (!exp || !sig) return false;
  const expNumber = Number(exp);
  if (!Number.isFinite(expNumber) || expNumber < Math.floor(Date.now() / 1000)) return false;

  const expected = signPayload(`attachment:${attachmentId}:${exp}`);
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(sig);
  if (expectedBuffer.length !== providedBuffer.length) return false;
  return timingSafeEqual(expectedBuffer, providedBuffer);
}
