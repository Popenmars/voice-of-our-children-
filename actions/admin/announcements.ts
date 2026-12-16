"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getClientIp } from "@/lib/ip";
import { requireAdmin } from "@/lib/auth/session";
import { writeAuditLog } from "@/lib/audit";
import { actionFail, actionOk, type ActionResult } from "@/lib/action-result";
import { fieldErrorsFromZod, firstFieldError } from "@/lib/validation/common";
import {
  announcementInputSchema,
  type AnnouncementInput,
} from "@/lib/validation/story";

function revalidateAnnouncementPaths() {
  revalidatePath("/");
  revalidatePath("/admin/announcements");
  revalidatePath("/admin");
}

export async function saveAnnouncementAction(
  input: AnnouncementInput & { id?: string },
): Promise<ActionResult<{ id: string }>> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  const parsed = announcementInputSchema.safeParse(input);
  if (!parsed.success) {
    return actionFail(firstFieldError(parsed.error), fieldErrorsFromZod(parsed.error));
  }

  const data = parsed.data;
  const existing = input.id
    ? await prisma.announcement.findUnique({
        where: { id: input.id },
        select: { id: true, publishedAt: true },
      })
    : null;

  if (input.id && !existing) return actionFail("Announcement not found.");

  const values = {
    title: data.title,
    body: data.body,
    pinned: data.pinned,
    status: data.status as "DRAFT" | "PUBLISHED",
    publishedAt:
      data.status === "PUBLISHED" ? (existing?.publishedAt ?? new Date()) : null,
  };

  const saved = existing
    ? await prisma.announcement.update({
        where: { id: existing.id },
        data: values,
        select: { id: true },
      })
    : await prisma.announcement.create({
        data: { ...values, authorId: admin.id },
        select: { id: true },
      });

  await writeAuditLog({
    actor: admin,
    action: existing
      ? data.status === "PUBLISHED"
        ? "announcement.update_published"
        : "announcement.update_draft"
      : data.status === "PUBLISHED"
        ? "announcement.publish"
        : "announcement.create_draft",
    entityType: "Announcement",
    entityId: saved.id,
    metadata: { title: data.title, status: data.status },
    ip,
  });

  revalidateAnnouncementPaths();
  revalidatePath(`/admin/announcements/${saved.id}/edit`);
  return actionOk(
    { id: saved.id },
    data.status === "PUBLISHED" ? "Announcement saved and published." : "Announcement saved as draft.",
  );
}

export async function setAnnouncementStatusAction(
  announcementId: string,
  status: "DRAFT" | "PUBLISHED",
): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  const announcement = await prisma.announcement.findUnique({
    where: { id: announcementId },
    select: { id: true, title: true, publishedAt: true },
  });
  if (!announcement) return actionFail("Announcement not found.");

  await prisma.announcement.update({
    where: { id: announcement.id },
    data: {
      status,
      publishedAt: status === "PUBLISHED" ? (announcement.publishedAt ?? new Date()) : null,
    },
  });

  await writeAuditLog({
    actor: admin,
    action: status === "PUBLISHED" ? "announcement.publish" : "announcement.unpublish",
    entityType: "Announcement",
    entityId: announcement.id,
    metadata: { title: announcement.title },
    ip,
  });

  revalidateAnnouncementPaths();
  return actionOk(undefined, status === "PUBLISHED" ? "Announcement published." : "Announcement moved to drafts.");
}

export async function deleteAnnouncementAction(
  announcementId: string,
  confirmation: string,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  if (confirmation.trim().toUpperCase() !== "DELETE") {
    return actionFail("Type DELETE to confirm this action.");
  }

  const announcement = await prisma.announcement.findUnique({
    where: { id: announcementId },
    select: { id: true, title: true },
  });
  if (!announcement) return actionFail("Announcement not found.");

  await prisma.announcement.delete({ where: { id: announcement.id } });

  await writeAuditLog({
    actor: admin,
    action: "announcement.delete",
    entityType: "Announcement",
    entityId: announcement.id,
    metadata: { title: announcement.title },
    ip,
  });

  revalidateAnnouncementPaths();
  return actionOk(undefined, "Announcement deleted.");
}
