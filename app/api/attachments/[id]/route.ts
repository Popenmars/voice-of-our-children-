import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { readUpload, verifyAttachmentSignature } from "@/lib/storage";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const url = new URL(request.url);
  const exp = url.searchParams.get("exp");
  const sig = url.searchParams.get("sig");

  if (!verifyAttachmentSignature(id, exp, sig)) {
    return NextResponse.json({ ok: false, message: "Link is invalid or has expired." }, { status: 403 });
  }

  const attachment = await prisma.attachment.findUnique({
    where: { id },
    select: {
      storageKey: true,
      originalName: true,
      mimeType: true,
      kind: true,
      visibility: true,
    },
  });

  if (!attachment) {
    return NextResponse.json({ ok: false, message: "Attachment not found." }, { status: 404 });
  }

  let buffer: Buffer;
  try {
    buffer = await readUpload(attachment.storageKey);
  } catch {
    return NextResponse.json({ ok: false, message: "Attachment not found." }, { status: 404 });
  }

  const headers = new Headers({
    "Content-Type": attachment.mimeType,
    "Content-Length": String(buffer.length),
    "Content-Disposition": `inline; filename="${attachment.originalName.replace(/["\\\r\n]/g, "_")}"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });

  if (attachment.kind === "DOCUMENT") {
    headers.set("Content-Security-Policy", "default-src 'none'; sandbox");
  }

  return new NextResponse(new Uint8Array(buffer), { status: 200, headers });
}
