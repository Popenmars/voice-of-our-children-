"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getClientIp } from "@/lib/ip";
import { requireAdmin } from "@/lib/auth/session";
import { writeAuditLog } from "@/lib/audit";
import { publishRealtime } from "@/lib/realtime";
import { actionFail, actionOk, type ActionResult } from "@/lib/action-result";
import { fieldErrorsFromZod, firstFieldError } from "@/lib/validation/common";
import {
  conversationUpdateSchema,
  type ConversationUpdateInput,
} from "@/lib/validation/messaging";

export async function updateConversationAction(
  conversationId: string,
  input: ConversationUpdateInput,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  const parsed = conversationUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return actionFail(firstFieldError(parsed.error), fieldErrorsFromZod(parsed.error));
  }

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: {
      id: true,
      userId: true,
      anonTokenHash: true,
      status: true,
      safeguardingFlag: true,
      safeguardingNote: true,
    },
  });
  if (!conversation) return actionFail("Conversation not found.");

  const data: {
    status?: "OPEN" | "PENDING" | "RESOLVED";
    safeguardingFlag?: boolean;
    safeguardingNote?: string | null;
    safeguardingFlaggedAt?: Date | null;
    safeguardingFlaggedById?: string | null;
  } = {};

  if (parsed.data.status && parsed.data.status !== conversation.status) {
    data.status = parsed.data.status;
  }

  if (typeof parsed.data.safeguardingFlag === "boolean") {
    if (parsed.data.safeguardingFlag) {
      data.safeguardingFlag = true;
      data.safeguardingNote = parsed.data.safeguardingNote?.trim() || conversation.safeguardingNote || null;
      data.safeguardingFlaggedAt = new Date();
      data.safeguardingFlaggedById = admin.id;
    } else {
      data.safeguardingFlag = false;
      data.safeguardingNote = null;
      data.safeguardingFlaggedAt = null;
      data.safeguardingFlaggedById = null;
    }
  } else if (
    typeof parsed.data.safeguardingNote === "string" &&
    parsed.data.safeguardingNote.trim() !== (conversation.safeguardingNote ?? "")
  ) {
    data.safeguardingNote = parsed.data.safeguardingNote.trim() || null;
  }

  if (Object.keys(data).length === 0) {
    return actionOk(undefined, "No changes to save.");
  }

  await prisma.conversation.update({ where: { id: conversationId }, data });

  await writeAuditLog({
    actor: admin,
    action:
      typeof data.safeguardingFlag === "boolean" && data.safeguardingFlag
        ? "conversation.safeguarding_flag"
        : data.safeguardingFlag === false
          ? "conversation.safeguarding_clear"
          : "conversation.update",
    entityType: "Conversation",
    entityId: conversationId,
    metadata: {
      ...(data.status ? { status: data.status } : {}),
      ...(typeof data.safeguardingFlag === "boolean"
        ? { safeguardingFlag: data.safeguardingFlag }
        : {}),
    },
    ip,
  });

  publishRealtime({
    type: "conversation:update",
    conversationId,
    userId: conversation.userId,
    anonHash: conversation.anonTokenHash,
  });

  revalidatePath("/admin/conversations");
  revalidatePath(`/admin/conversations/${conversationId}`);
  revalidatePath("/admin");
  return actionOk(undefined, "Conversation updated.");
}

export async function acknowledgeConversationDeletionNoticeAction(
  conversationId: string,
): Promise<ActionResult> {
  await requireAdmin();

  const updated = await prisma.conversation.updateMany({
    where: {
      id: conversationId,
      userDeletedAt: { not: null },
      adminDeletionNoticeReadAt: null,
    },
    data: { adminDeletionNoticeReadAt: new Date() },
  });

  if (updated.count === 0) {
    return actionOk(undefined, "Deletion notice already reviewed.");
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/admin/conversations");
  revalidatePath(`/admin/conversations/${conversationId}`);
  return actionOk(undefined, "Deletion notice reviewed.");
}

export async function updateEnquiryStatusAction(
  enquiryId: string,
  status: "NEW" | "READ" | "ARCHIVED",
): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  if (!["NEW", "READ", "ARCHIVED"].includes(status)) {
    return actionFail("Invalid status.");
  }

  const enquiry = await prisma.contactEnquiry.findUnique({
    where: { id: enquiryId },
    select: { id: true },
  });
  if (!enquiry) return actionFail("Enquiry not found.");

  await prisma.contactEnquiry.update({
    where: { id: enquiryId },
    data: {
      status,
      readAt: status === "NEW" ? null : new Date(),
    },
  });

  await writeAuditLog({
    actor: admin,
    action: "enquiry.status_update",
    entityType: "ContactEnquiry",
    entityId: enquiryId,
    metadata: { status },
    ip,
  });

  revalidatePath("/admin/enquiries");
  revalidatePath("/admin");
  return actionOk(undefined, "Enquiry updated.");
}
