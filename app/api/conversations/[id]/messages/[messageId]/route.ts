import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getClientIp } from "@/lib/ip";
import { rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { publishRealtime } from "@/lib/realtime";
import { MESSAGE_EDIT_WINDOW_MS } from "@/lib/constants";
import {
  buildMessagePreview,
  getConversationForViewer,
} from "@/lib/messaging/access";
import { serializeMessages } from "@/lib/messaging/serialize";
import { editMessageSchema } from "@/lib/validation/messaging";

type RouteContext = { params: Promise<{ id: string; messageId: string }> };

const DELETED_NOTICE_BODY = "A message was deleted.";

type ConversationAccess = NonNullable<
  Awaited<ReturnType<typeof getConversationForViewer>>
>;

function isOwnMessage(
  access: ConversationAccess,
  message: { senderType: string; senderUserId: string | null },
): boolean {
  const { viewer, conversation } = access;
  if (message.senderType === "SYSTEM") return false;

  if (viewer.kind === "admin") {
    return (
      message.senderType === "ADMIN" &&
      (message.senderUserId === null || message.senderUserId === viewer.user.id)
    );
  }

  if (message.senderType !== "USER") return false;

  if (viewer.kind === "anonymous") {
    return conversation.type === "ANONYMOUS" && message.senderUserId === null;
  }

  return message.senderUserId === viewer.user.id;
}

function withinEditWindow(message: { createdAt: Date; deletedAt: Date | null }): boolean {
  if (message.deletedAt) return false;
  return Date.now() - message.createdAt.getTime() <= MESSAGE_EDIT_WINDOW_MS;
}

function editWindowMessage(): string {
  return `Messages can only be edited or deleted within ${Math.round(
    MESSAGE_EDIT_WINDOW_MS / 60000,
  )} minutes of being sent.`;
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!hasValidOrigin(request)) {
    return NextResponse.json({ ok: false, message: "Invalid request origin." }, { status: 403 });
  }

  const { id, messageId } = await context.params;
  const access = await getConversationForViewer(id);
  if (!access) {
    return NextResponse.json({ ok: false, message: "Conversation not found." }, { status: 404 });
  }

  const ip = getClientIp(request.headers);
  const limit = rateLimit(`message-edit:${ip}:${id}`, 60, 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, message: rateLimitMessage(limit.retryAfterSeconds) },
      { status: 429 },
    );
  }

  const message = await prisma.message.findFirst({
    where: { id: messageId, conversationId: id },
    include: { attachments: true },
  });
  if (!message) {
    return NextResponse.json({ ok: false, message: "Message not found." }, { status: 404 });
  }
  if (!isOwnMessage(access, message)) {
    return NextResponse.json(
      { ok: false, message: "You can only edit your own messages." },
      { status: 403 },
    );
  }
  if (!withinEditWindow(message)) {
    return NextResponse.json({ ok: false, message: editWindowMessage() }, { status: 403 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid submission." }, { status: 400 });
  }

  const parsed = editMessageSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid message." },
      { status: 400 },
    );
  }

  const body = parsed.data.body.trim();
  if (!body && message.attachments.length === 0) {
    return NextResponse.json(
      { ok: false, message: "Write a message before saving." },
      { status: 400 },
    );
  }

  const previousBody = (message.body ?? "").trim();
  if (body === previousBody) {
    return NextResponse.json({
      ok: true,
      data: {
        message: serializeMessages([message], access.viewer.kind)[0],
        original: null,
        replacedMessageId: message.id,
        unchanged: true,
      },
    });
  }

  const { conversation } = access;
  const latest = await prisma.message.findFirst({
    where: { conversationId: id },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  const hasAudio = message.attachments.some((attachment) => attachment.kind === "AUDIO");
  const hasOtherAttachments = message.attachments.some(
    (attachment) => attachment.kind !== "AUDIO",
  );
  const now = new Date();
  const correctedCreatedAt = new Date(message.createdAt.getTime() + 1);

  const result = await prisma.$transaction(async (tx) => {
    await tx.message.update({
      where: { id: message.id },
      data: { editedAt: now, supersededAt: now },
    });

    const revision = await tx.message.create({
      data: {
        conversationId: id,
        senderType: message.senderType,
        senderUserId: message.senderUserId,
        body: body || null,
        createdAt: correctedCreatedAt,
        editedAt: now,
        editedVersionOfId: message.id,
      },
    });

    if (message.attachments.length > 0) {
      await tx.attachment.updateMany({
        where: { messageId: message.id },
        data: { messageId: revision.id },
      });
    }

    if (latest?.id === message.id) {
      await tx.conversation.update({
        where: { id },
        data: {
          lastMessageAt: correctedCreatedAt,
          lastMessagePreview: buildMessagePreview(
            body || null,
            hasAudio,
            hasOtherAttachments,
          ),
        },
      });
    }

    const [original, savedRevision] = await Promise.all([
      tx.message.findUniqueOrThrow({
        where: { id: message.id },
        include: { attachments: true },
      }),
      tx.message.findUniqueOrThrow({
        where: { id: revision.id },
        include: { attachments: true },
      }),
    ]);

    return { original, revision: savedRevision };
  });

  publishRealtime({
    type: "conversation:update",
    conversationId: id,
    userId: conversation.userId,
    anonHash: conversation.anonTokenHash,
  });

  return NextResponse.json({
    ok: true,
    data: {
      message: serializeMessages([result.revision], access.viewer.kind)[0],
      original:
        access.viewer.kind === "admin"
          ? serializeMessages([result.original], "admin")[0]
          : null,
      replacedMessageId: message.id,
      unchanged: false,
    },
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!hasValidOrigin(request)) {
    return NextResponse.json({ ok: false, message: "Invalid request origin." }, { status: 403 });
  }

  const { id, messageId } = await context.params;
  const access = await getConversationForViewer(id);
  if (!access) {
    return NextResponse.json({ ok: false, message: "Conversation not found." }, { status: 404 });
  }

  const ip = getClientIp(request.headers);
  const limit = rateLimit(`message-delete:${ip}:${id}`, 60, 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, message: rateLimitMessage(limit.retryAfterSeconds) },
      { status: 429 },
    );
  }

  const message = await prisma.message.findFirst({
    where: { id: messageId, conversationId: id },
    include: { attachments: true },
  });
  if (!message) {
    return NextResponse.json({ ok: false, message: "Message not found." }, { status: 404 });
  }
  if (message.deletedAt) {
    return NextResponse.json(
      { ok: false, message: "This message has already been deleted." },
      { status: 409 },
    );
  }
  if (!isOwnMessage(access, message)) {
    return NextResponse.json(
      { ok: false, message: "You can only delete your own messages." },
      { status: 403 },
    );
  }
  if (!withinEditWindow(message)) {
    return NextResponse.json({ ok: false, message: editWindowMessage() }, { status: 403 });
  }

  const { conversation } = access;

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.message.update({
      where: { id: message.id },
      data: { deletedAt: new Date() },
      include: { attachments: true },
    });
    const notice = await tx.message.create({
      data: {
        conversationId: id,
        senderType: "SYSTEM",
        body: DELETED_NOTICE_BODY,
      },
      include: { attachments: true },
    });
    await tx.conversation.update({
      where: { id },
      data: {
        lastMessageAt: notice.createdAt,
        lastMessagePreview: DELETED_NOTICE_BODY,
      },
    });
    return { updated, notice };
  });

  publishRealtime({
    type: "message:new",
    conversationId: id,
    userId: conversation.userId,
    anonHash: conversation.anonTokenHash,
  });

  return NextResponse.json({
    ok: true,
    data: {
      message: serializeMessages([result.updated], access.viewer.kind)[0],
      notice: serializeMessages([result.notice], access.viewer.kind)[0],
    },
  });
}

export const dynamic = "force-dynamic";
