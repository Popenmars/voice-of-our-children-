import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession, isAdminRole } from "@/lib/auth/session";
import { readUpload } from "@/lib/storage";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;

  const attachment = await prisma.attachment.findUnique({
    where: { id },
    select: {
      storageKey: true,
      mimeType: true,
      kind: true,
      visibility: true,
      coverForStory: { select: { status: true } },
      story: { select: { status: true } },
    },
  });

  if (!attachment || attachment.visibility !== "PUBLIC" || attachment.kind !== "IMAGE") {
    return NextResponse.json({ ok: false, message: "Image not found." }, { status: 404 });
  }

  const linkedStory = attachment.coverForStory ?? attachment.story;
  if (linkedStory && linkedStory.status !== "PUBLISHED") {
    const session = await getSession();
    if (!session || !isAdminRole(session.role)) {
      return NextResponse.json({ ok: false, message: "Image not found." }, { status: 404 });
    }
  }

  let buffer: Buffer;
  try {
    buffer = await readUpload(attachment.storageKey);
  } catch {
    return NextResponse.json({ ok: false, message: "Image not found." }, { status: 404 });
  }

  const isPubliclyCacheable = !linkedStory || linkedStory.status === "PUBLISHED";

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": attachment.mimeType,
      "Content-Length": String(buffer.length),
      "Cache-Control": isPubliclyCacheable
        ? "public, max-age=3600"
        : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
