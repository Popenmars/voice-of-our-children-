import "server-only";
import { prisma } from "@/lib/db";
import { getAnonymousTokenHashes } from "@/lib/auth/anonymous";
import { getSession, isAdminRole, type SessionUser } from "@/lib/auth/session";

export type MessagingViewer =
  | { kind: "user"; user: SessionUser; tokenHashes: [] }
  | { kind: "admin"; user: SessionUser; tokenHashes: [] }
  | { kind: "anonymous"; user: null; tokenHashes: string[] };

export async function resolveMessagingViewer(): Promise<MessagingViewer | null> {
  const user = await getSession();
  if (user) {
    return {
      kind: isAdminRole(user.role) ? "admin" : "user",
      user,
      tokenHashes: [],
    };
  }

  const tokenHashes = await getAnonymousTokenHashes();
  if (tokenHashes.length > 0) {
    return { kind: "anonymous", user: null, tokenHashes };
  }

  return null;
}

export async function getConversationForViewer(conversationId: string) {
  const viewer = await resolveMessagingViewer();
  if (!viewer) return null;

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      user: { select: { id: true, name: true, email: true, status: true } },
    },
  });

  if (!conversation) return null;

  if (viewer.kind === "admin") {
    return { viewer, conversation };
  }

  if (
    viewer.kind === "user" &&
    conversation.type === "REGISTERED" &&
    conversation.userId === viewer.user.id
  ) {
    if (conversation.userDeletedAt) return null;
    return { viewer, conversation };
  }

  if (
    viewer.kind === "anonymous" &&
    conversation.type === "ANONYMOUS" &&
    conversation.anonTokenHash &&
    viewer.tokenHashes.includes(conversation.anonTokenHash)
  ) {
    return { viewer, conversation };
  }

  return null;
}

export const MESSAGE_PAGE_LIMIT = 200;

export async function getMessagesForConversation(conversationId: string) {
  return prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    take: -MESSAGE_PAGE_LIMIT,
    include: { attachments: true },
  });
}

export function buildMessagePreview(body: string | null, hasAudio: boolean, hasOtherAttachments: boolean): string {
  const trimmed = body?.replace(/\s+/g, " ").trim();
  if (trimmed) return trimmed.slice(0, 160);
  if (hasAudio) return "Voice note";
  if (hasOtherAttachments) return "Attachment";
  return "New message";
}
