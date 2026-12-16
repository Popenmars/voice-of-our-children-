import "server-only";
import path from "node:path";
import {
  ALLOWED_UPLOADS,
  MAX_ATTACHMENT_BYTES,
  type AttachmentKindValue,
} from "@/lib/constants";

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export type ValidatedUpload = {
  buffer: Buffer;
  mimeType: string;
  kind: AttachmentKindValue;
  extension: string;
  originalName: string;
  size: number;
};

export type UploadValidationResult =
  | { ok: true; file: ValidatedUpload }
  | { ok: false; error: string };

function startsWith(buffer: Buffer, bytes: number[], offset = 0): boolean {
  if (buffer.length < offset + bytes.length) return false;
  for (let i = 0; i < bytes.length; i += 1) {
    if (buffer[offset + i] !== bytes[i]) return false;
  }
  return true;
}

function detectMime(buffer: Buffer): string | null {
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  if (
    buffer.length >= 6 &&
    ["GIF87a", "GIF89a"].includes(buffer.subarray(0, 6).toString("ascii"))
  ) {
    return "image/gif";
  }
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }
  if (startsWith(buffer, [0x1a, 0x45, 0xdf, 0xa3])) return "audio/webm";
  if (buffer.length >= 4 && buffer.subarray(0, 4).toString("ascii") === "OggS") return "audio/ogg";
  if (buffer.length >= 3 && buffer.subarray(0, 3).toString("ascii") === "ID3") return "audio/mpeg";
  if (buffer.length >= 2 && buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0) return "audio/mpeg";
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii");
    if (brand.startsWith("M4A") || brand === "mp42" || brand === "isom" || brand === "M4V ") {
      return "audio/mp4";
    }
  }
  return null;
}

function isZip(buffer: Buffer): boolean {
  return startsWith(buffer, [0x50, 0x4b, 0x03, 0x04]);
}

function isProbablyText(buffer: Buffer): boolean {
  const sample = buffer.subarray(0, Math.min(buffer.length, 4096));
  let nonPrintable = 0;
  for (const byte of sample) {
    if (byte === 0) return false;
    if (byte < 9 || (byte > 13 && byte < 32)) nonPrintable += 1;
  }
  return nonPrintable / Math.max(sample.length, 1) < 0.02;
}

export function sanitizeOriginalName(name: string): string {
  const base = path.basename(name || "upload");
  const cleaned = base.replace(/[^A-Za-z0-9._ ()\-]/g, "_").replace(/\s+/g, " ").trim();
  return (cleaned || "upload").slice(0, 120);
}

export async function validateUploadFile(
  file: File,
  options: { maxBytes?: number; imagesOnly?: boolean; audioOnly?: boolean } = {},
): Promise<UploadValidationResult> {
  const maxBytes = options.maxBytes ?? MAX_ATTACHMENT_BYTES;

  if (file.size <= 0) {
    return { ok: false, error: "The file is empty." };
  }
  if (file.size > maxBytes) {
    const limitMb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
    return { ok: false, error: `The file is too large. Maximum size is ${limitMb} MB.` };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length > maxBytes) {
    return { ok: false, error: "The file is too large." };
  }

  const originalName = sanitizeOriginalName(file.name || "upload");
  const extension = path.extname(originalName).toLowerCase();

  let mimeType = detectMime(buffer);

  if (!mimeType) {
    if (extension === ".txt" && isProbablyText(buffer)) {
      mimeType = "text/plain";
    } else if (extension === ".docx" && isZip(buffer)) {
      mimeType = DOCX_MIME;
    }
  }

  if (!mimeType) {
    return { ok: false, error: "This file type is not supported." };
  }

  const allowed = ALLOWED_UPLOADS[mimeType];
  if (!allowed) {
    return { ok: false, error: "This file type is not supported." };
  }

  if (extension && !allowed.extensions.includes(extension)) {
    if (!(mimeType === "audio/mp4" && extension === ".mp3")) {
      return { ok: false, error: "The file name does not match its contents." };
    }
  }

  if (options.imagesOnly && allowed.kind !== "IMAGE") {
    return { ok: false, error: "Only image files are allowed here." };
  }
  if (options.audioOnly && allowed.kind !== "AUDIO") {
    return { ok: false, error: "Only audio files are allowed here." };
  }

  return {
    ok: true,
    file: {
      buffer,
      mimeType,
      kind: allowed.kind,
      extension: allowed.extensions[0],
      originalName,
      size: buffer.length,
    },
  };
}
