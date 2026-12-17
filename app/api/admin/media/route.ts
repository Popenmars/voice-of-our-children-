import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession, isAdminRole } from "@/lib/auth/session";
import { getClientIp } from "@/lib/ip";
import { rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { validateUploadFile } from "@/lib/media";
import { saveUpload } from "@/lib/storage";
import { MAX_EDITOR_IMAGE_BYTES } from "@/lib/constants";

export async function POST(request: Request) {
  if (!hasValidOrigin(request)) {
    return NextResponse.json({ ok: false, message: "Invalid request origin." }, { status: 403 });
  }

  const session = await getSession();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ ok: false, message: "Not authorised." }, { status: 403 });
  }

  const ip = getClientIp(request.headers);
  const limit = rateLimit(`editor-media:${session.id}:${ip}`, 60, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, message: rateLimitMessage(limit.retryAfterSeconds) },
      { status: 429 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid upload." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ ok: false, message: "Choose an image to upload." }, { status: 400 });
  }

  const validated = await validateUploadFile(file, {
    maxBytes: MAX_EDITOR_IMAGE_BYTES,
    imagesOnly: true,
  });
  if (!validated.ok) {
    return NextResponse.json({ ok: false, message: validated.error }, { status: 400 });
  }

  try {
    const storageKey = await saveUpload(validated.file.buffer, {
      extension: validated.file.extension,
      mimeType: validated.file.mimeType,
      kind: "IMAGE",
      visibility: "PUBLIC",
    });
    const attachment = await prisma.attachment.create({
      data: {
        storageKey,
        originalName: validated.file.originalName,
        mimeType: validated.file.mimeType,
        kind: "IMAGE",
        visibility: "PUBLIC",
        size: validated.file.size,
      },
      select: { id: true },
    });

    return NextResponse.json({
      ok: true,
      data: { id: attachment.id, url: `/api/media/${attachment.id}` },
    });
  } catch (error) {
    console.error("[media] Editor image upload failed:", (error as Error).message);
    return NextResponse.json(
      { ok: false, message: "The image could not be saved. Please try again." },
      { status: 500 },
    );
  }
}
