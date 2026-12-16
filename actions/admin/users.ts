"use server";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getClientIp } from "@/lib/ip";
import { requireAdmin } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { writeAuditLog } from "@/lib/audit";
import { actionFail, actionOk, type ActionResult } from "@/lib/action-result";

export async function setUserSuspendedAction(
  userId: string,
  suspend: boolean,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true, status: true },
  });

  if (!target || target.role !== "USER") return actionFail("User not found.");
  if (target.status === "DELETED") return actionFail("This account has been deleted.");

  await prisma.user.update({
    where: { id: target.id },
    data: {
      status: suspend ? "SUSPENDED" : "ACTIVE",
      sessionVersion: { increment: 1 },
    },
  });

  await writeAuditLog({
    actor: admin,
    action: suspend ? "user.suspend" : "user.reactivate",
    entityType: "User",
    entityId: target.id,
    ip,
  });

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${target.id}`);
  return actionOk(undefined, suspend ? "Account suspended." : "Account reactivated.");
}

export async function deleteUserAction(
  userId: string,
  confirmation: string,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  if (confirmation.trim().toUpperCase() !== "DELETE") {
    return actionFail("Type DELETE to confirm this action.");
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true, status: true },
  });

  if (!target || target.role !== "USER") return actionFail("User not found.");
  if (target.status === "DELETED") return actionFail("This account has already been deleted.");

  const unusablePassword = await hashPassword(randomBytes(32).toString("base64url"));

  await prisma.user.update({
    where: { id: target.id },
    data: {
      status: "DELETED",
      deletedAt: new Date(),
      name: null,
      email: `deleted-${target.id}@deleted.invalid`,
      passwordHash: unusablePassword,
      sessionVersion: { increment: 1 },
    },
  });

  await writeAuditLog({
    actor: admin,
    action: "user.delete",
    entityType: "User",
    entityId: target.id,
    metadata: { previousEmail: target.email },
    ip,
  });

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${target.id}`);
  return actionOk(undefined, "Account deleted. Conversation history has been retained for safeguarding records.");
}
