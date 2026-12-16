import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hasValidOrigin } from "@/lib/security";
import { publishRealtime } from "@/lib/realtime";
import { getConversationForViewer } from "@/lib/messaging/access";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  if (!hasValidOrigin(request)) {
    return NextResponse.json({ ok: false, message: "Invalid request origin." }, { status: 403 });
  }

  const { id } = await context.params;
  const access = await getConversationForViewer(id);
  if (!access) {
    return NextResponse.json({ ok: false, message: "Conversation not found." }, { status: 404 });
  }

  const { viewer, conversation } = access;
  const isAdmin = viewer.kind === "admin";

  await prisma.$transaction([
    prisma.message.updateMany({
      where: {
        conversationId: id,
        senderType: isAdmin ? "USER" : "ADMIN",
        readAt: null,
      },
      data: { readAt: new Date() },
    }),
    prisma.conversation.update({
      where: { id },
      data: isAdmin ? { adminUnreadCount: 0 } : { userUnreadCount: 0 },
    }),
  ]);

  publishRealtime({
    type: "conversation:update",
    conversationId: id,
    userId: conversation.userId,
    anonHash: conversation.anonTokenHash,
  });

  return NextResponse.json({ ok: true });
}
