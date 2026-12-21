import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import { getAuthSecret, getCloudinaryConfig, getCloudinaryFolder, getStorageDir } from "@/lib/env";
import type { AttachmentKindValue } from "@/lib/constants";

const STORAGE_KEY_PATTERN = /^[a-f0-9-]{36}\.[a-z0-9]{2,5}$/i;
const CLOUDINARY_KEY_PREFIX = "cloudinary:";
const CLOUDINARY_RETRY_ATTEMPTS = 3;
const TRANSIENT_CLOUDINARY_STATUS_CODES = new Set([408, 420, 429, 500, 502, 503, 504]);
const TRANSIENT_NETWORK_CODES = new Set([
  "EAI_AGAIN",
  "ECONNREFUSED",
  "ECONNRESET",
  "ENOTFOUND",
  "EPIPE",
  "ETIMEDOUT",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_SOCKET",
]);

type CloudinaryResourceType = "image" | "video" | "raw";
type CloudinaryDeliveryType = "upload" | "authenticated";

type CloudinaryRef = {
  resourceType: CloudinaryResourceType;
  deliveryType: CloudinaryDeliveryType;
  format: string;
  publicId: string;
};

type CloudinaryFailure = {
  code?: string;
  http_code?: number;
  name?: string;
  message?: string;
  statusCode?: number;
};

function isTransientCloudinaryFailure(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const failure = error as CloudinaryFailure;
  const status = failure.http_code ?? failure.statusCode;
  if (typeof status === "number" && TRANSIENT_CLOUDINARY_STATUS_CODES.has(status)) {
    return true;
  }
  if (failure.code && TRANSIENT_NETWORK_CODES.has(failure.code)) return true;
  if (failure.name === "TimeoutError") return true;
  const description = `${failure.name ?? ""} ${failure.message ?? ""}`.toLowerCase();
  return /timeout|timed out|econnreset|etimedout|eai_again|socket hang up|too many requests|status code - 5\d\d/.test(
    description,
  );
}

async function withCloudinaryRetry<T>(operation: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= CLOUDINARY_RETRY_ATTEMPTS; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt === CLOUDINARY_RETRY_ATTEMPTS || !isTransientCloudinaryFailure(error)) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 350 * attempt));
    }
  }
  throw lastError;
}

export type SaveUploadOptions = {
  extension: string;
  mimeType: string;
  kind: AttachmentKindValue;
  visibility: "PRIVATE" | "PUBLIC";
};

function configureCloudinary(): boolean {
  const config = getCloudinaryConfig();
  if (!config) return false;
  cloudinary.config({
    cloud_name: config.cloudName,
    api_key: config.apiKey,
    api_secret: config.apiSecret,
    secure: true,
  });
  return true;
}

function resourceTypeFor(kind: AttachmentKindValue): CloudinaryResourceType {
  if (kind === "IMAGE") return "image";
  if (kind === "AUDIO") return "video";
  return "raw";
}

function encodeCloudinaryKey(ref: CloudinaryRef): string {
  return `${CLOUDINARY_KEY_PREFIX}${ref.resourceType}:${ref.deliveryType}:${ref.format}:${ref.publicId}`;
}

function parseCloudinaryKey(key: string): CloudinaryRef | null {
  if (!key.startsWith(CLOUDINARY_KEY_PREFIX)) return null;
  const [resourceType, deliveryType, format, ...publicIdParts] = key
    .slice(CLOUDINARY_KEY_PREFIX.length)
    .split(":");
  const publicId = publicIdParts.join(":");
  if (!publicId) return null;
  if (resourceType !== "image" && resourceType !== "video" && resourceType !== "raw") return null;
  if (deliveryType !== "upload" && deliveryType !== "authenticated") return null;
  if (!/^[a-z0-9]*$/i.test(format)) return null;
  return { resourceType, deliveryType, format, publicId };
}

async function saveToCloudinary(buffer: Buffer, options: SaveUploadOptions): Promise<string> {
  if (!configureCloudinary()) {
    throw new Error("Cloudinary is not configured.");
  }
  const resourceType = resourceTypeFor(options.kind);
  const deliveryType: CloudinaryDeliveryType =
    options.visibility === "PRIVATE" ? "authenticated" : "upload";
  const extension = options.extension.startsWith(".")
    ? options.extension.toLowerCase()
    : `.${options.extension.toLowerCase()}`;
  const folder = getCloudinaryFolder();
  const id = randomUUID();
  const publicId = resourceType === "raw" ? `${folder}/${id}${extension}` : `${folder}/${id}`;

  const result = await withCloudinaryRetry(() =>
    cloudinary.uploader.upload(buffer, {
      resource_type: resourceType,
      type: deliveryType,
      public_id: publicId,
      filename: `${id}${extension}`,
      unique_filename: false,
      overwrite: false,
    }),
  );

  const format =
    resourceType === "raw" ? "" : result.format || extension.replace(/^\./, "");
  return encodeCloudinaryKey({
    resourceType,
    deliveryType,
    format,
    publicId: result.public_id || publicId,
  });
}

async function readFromCloudinary(ref: CloudinaryRef): Promise<Buffer> {
  if (!configureCloudinary()) {
    throw new Error("Cloudinary is not configured.");
  }
  const url =
    ref.deliveryType === "authenticated"
      ? cloudinary.utils.private_download_url(ref.publicId, ref.format, {
          resource_type: ref.resourceType,
          type: "authenticated",
          expires_at: Math.floor(Date.now() / 1000) + 60,
        })
      : cloudinary.url(ref.publicId, {
          resource_type: ref.resourceType,
          type: "upload",
          format: ref.format || undefined,
          secure: true,
        });
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    console.error(`[storage] Cloudinary download failed with status ${response.status}.`);
    throw new Error("Uploaded file could not be retrieved.");
  }
  return Buffer.from(await response.arrayBuffer());
}

async function deleteFromCloudinary(ref: CloudinaryRef): Promise<void> {
  if (!configureCloudinary()) return;
  await cloudinary.uploader.destroy(ref.publicId, {
    resource_type: ref.resourceType,
    type: ref.deliveryType,
    invalidate: true,
  });
}

export async function saveUpload(buffer: Buffer, options: SaveUploadOptions): Promise<string> {
  if (getCloudinaryConfig()) {
    return saveToCloudinary(buffer, options);
  }
  const dir = getStorageDir();
  await mkdir(dir, { recursive: true });
  const extension = options.extension.replace(/^\./, "");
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
  const ref = parseCloudinaryKey(key);
  if (ref) {
    return readFromCloudinary(ref);
  }
  return readFile(resolveStoragePath(key));
}

export async function deleteUpload(key: string): Promise<void> {
  const ref = parseCloudinaryKey(key);
  if (ref) {
    try {
      await deleteFromCloudinary(ref);
    } catch (error) {
      console.error("[storage] Cloudinary delete failed:", (error as Error).message);
    }
    return;
  }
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
