import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getClientIp } from "@/lib/ip";
import { rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { hasValidOrigin } from "@/lib/security";
import { validateUploadFile, type ValidatedUpload } from "@/lib/media";
import { deleteUpload, saveUpload } from "@/lib/storage";
import { publishRealtime } from "@/lib/realtime";
import {
  MESSAGE_PAGE_LIMIT,
  buildMessagePreview,
  getConversationForViewer,
} from "@/lib/messaging/access";
import { serializeMessages, type MessageRecord } from "@/lib/messaging/serialize";
import { MAX_ATTACHMENTS_PER_MESSAGE } from "@/lib/constants";
import { sendMessageSchema } from "@/lib/validation/messaging";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const access = await getConversationForViewer(id);
  if (!access) {
    return NextResponse.json({ ok: false, message: "Conversation not found." }, { status: 404 });
  }

  const url = new URL(request.url);
  const after = url.searchParams.get("after");
  let afterDate: Date | null = null;
  if (after) {
    const parsed = new Date(after);
    if (Number.isNaN(parsed.getTime())) {
      return NextResponse.json({ ok: false, message: "Invalid cursor." }, { status: 400 });
    }
    afterDate = parsed;
  }

  const messages = await prisma.message.findMany({
    where: {
      conversationId: id,
      ...(afterDate ? { createdAt: { gte: afterDate } } : {}),
    },
    orderBy: { createdAt: "asc" },
    take: afterDate ? 100 : -MESSAGE_PAGE_LIMIT,
    include: { attachments: true },
  });

  return NextResponse.json({
    ok: true,
    data: {
      messages: serializeMessages(messages, access.viewer.kind),
      conversation: {
        status: access.conversation.status,
        safeguardingFlag: access.conversation.safeguardingFlag,
      },
    },
  });
}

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
  const ip = getClientIp(request.headers);
  const limit = rateLimit(`message:${ip}:${id}`, 40, 60 * 1000);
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
    return NextResponse.json({ ok: false, message: "Invalid submission." }, { status: 400 });
  }

  const parsed = sendMessageSchema.safeParse({ body: String(formData.get("body") ?? "") });
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid message." },
      { status: 400 },
    );
  }

  const body = parsed.data.body?.trim() || null;
  const files = formData
    .getAll("attachments")
    .filter((value): value is File => value instanceof File && value.size > 0);

  if (files.length > MAX_ATTACHMENTS_PER_MESSAGE) {
    return NextResponse.json(
      { ok: false, message: `You can attach up to ${MAX_ATTACHMENTS_PER_MESSAGE} files per message.` },
      { status: 400 },
    );
  }
  if (!body && files.length === 0) {
    return NextResponse.json(
      { ok: false, message: "Write a message or attach a file before sending." },
      { status: 400 },
    );
  }

  const validated: ValidatedUpload[] = [];
  for (const file of files) {
    const result = await validateUploadFile(file);
    if (!result.ok) {
      return NextResponse.json({ ok: false, message: result.error }, { status: 400 });
    }
    validated.push(result.file);
  }

  const stored: { key: string; file: ValidatedUpload }[] = [];
  try {
    for (const file of validated) {
      stored.push({
        key: await saveUpload(file.buffer, {
          extension: file.extension,
          mimeType: file.mimeType,
          kind: file.kind,
          visibility: "PRIVATE",
        }),
        file,
      });
    }
  } catch (error) {
    console.error("[messaging] Failed to store attachment:", (error as Error).message);
    await Promise.all(stored.map((item) => deleteUpload(item.key)));
    return NextResponse.json(
      { ok: false, message: "We could not store your attachment. Please try again." },
      { status: 500 },
    );
  }

  const isAdmin = viewer.kind === "admin";
  const senderType = isAdmin ? "ADMIN" : "USER";
  const senderUserId = viewer.user?.id ?? null;
  const hasAudio = stored.some((item) => item.file.kind === "AUDIO");
  const hasOtherAttachments = stored.some((item) => item.file.kind !== "AUDIO");
  const preview = buildMessagePreview(body, hasAudio, hasOtherAttachments);

  try {
    const created = await prisma.$transaction(async (tx) => {
      const message = await tx.message.create({
        data: {
          conversationId: id,
          senderType,
          senderUserId,
          body,
          attachments: {
            create: stored.map((item) => ({
              storageKey: item.key,
              originalName: item.file.originalName,
              mimeType: item.file.mimeType,
              kind: item.file.kind,
              visibility: "PRIVATE",
              size: item.file.size,
            })),
          },
        },
        include: { attachments: true },
      });

      await tx.conversation.update({
        where: { id },
        data: {
          lastMessageAt: message.createdAt,
          lastMessagePreview: preview,
          ...(isAdmin
            ? { adminUnreadCount: 0, userUnreadCount: { increment: 1 } }
            : {
                userUnreadCount: 0,
                adminUnreadCount: { increment: 1 },
                status: "OPEN",
              }),
        },
      });

      return message;
    });

    publishRealtime({
      type: "message:new",
      conversationId: id,
      userId: conversation.userId,
      anonHash: conversation.anonTokenHash,
    });

    const serialized = serializeMessages([created as MessageRecord], access.viewer.kind);
    return NextResponse.json({ ok: true, data: { message: serialized[0] } });
  } catch (error) {
    console.error("[messaging] Failed to send message:", (error as Error).message);
    await Promise.all(stored.map((item) => deleteUpload(item.key)));
    return NextResponse.json(
      { ok: false, message: "Your message could not be sent. Please try again." },
      { status: 500 },
    );
  }
}
