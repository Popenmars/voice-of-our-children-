"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { getClientIp } from "@/lib/ip";
import { writeAuditLog } from "@/lib/audit";
import { publishRealtime } from "@/lib/realtime";
import { actionFail, actionOk, type ActionResult } from "@/lib/action-result";

export async function deleteConversationAction(
  conversationId: string,
): Promise<ActionResult> {
  const session = await getSession();
  if (!session) {
    return actionFail("Please sign in to delete a conversation.");
  }

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: {
      id: true,
      userId: true,
      type: true,
      anonTokenHash: true,
      userDeletedAt: true,
    },
  });

  if (
    !conversation ||
    conversation.type !== "REGISTERED" ||
    conversation.userId !== session.id
  ) {
    return actionFail("Conversation not found.");
  }

  if (conversation.userDeletedAt) {
    revalidatePath("/messages");
    return actionOk(undefined, "Conversation deleted.");
  }

  await prisma.conversation.update({
    where: { id: conversationId },
    data: {
      userDeletedAt: new Date(),
      adminDeletionNoticeReadAt: null,
      userUnreadCount: 0,
    },
  });

  const ip = getClientIp(await headers());
  await writeAuditLog({
    actor: { id: session.id, email: session.email },
    action: "conversation.user_delete",
    entityType: "Conversation",
    entityId: conversationId,
    metadata: { type: conversation.type },
    ip,
  });

  publishRealtime({
    type: "conversation:deleted",
    conversationId,
    userId: conversation.userId,
    anonHash: conversation.anonTokenHash,
  });

  revalidatePath("/messages");
  revalidatePath("/admin", "layout");
  revalidatePath("/admin/conversations");
  return actionOk(undefined, "Conversation deleted.");
}
