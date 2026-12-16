"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getClientIp } from "@/lib/ip";
import { requireAdmin } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { writeAuditLog } from "@/lib/audit";
import { actionFail, actionOk, type ActionResult } from "@/lib/action-result";
import { fieldErrorsFromZod, firstFieldError } from "@/lib/validation/common";
import {
  contactSettingsSchema,
  createAdminSchema,
  orgProfileSchema,
  type ContactSettingsInput,
  type CreateAdminInput,
  type OrgProfileInput,
} from "@/lib/validation/admin";

function nullIfEmpty(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function updateContactSettingsAction(
  input: ContactSettingsInput,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  const parsed = contactSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return actionFail(firstFieldError(parsed.error), fieldErrorsFromZod(parsed.error));
  }

  const data = parsed.data;
  const values = {
    email: nullIfEmpty(data.email),
    phone: nullIfEmpty(data.phone),
    whatsappNumber: nullIfEmpty(data.whatsappNumber),
    whatsappMessage: nullIfEmpty(data.whatsappMessage),
    instagramUrl: nullIfEmpty(data.instagramUrl),
    tiktokUrl: nullIfEmpty(data.tiktokUrl),
    address: nullIfEmpty(data.address),
    updatedById: admin.id,
  };

  await prisma.contactSettings.upsert({
    where: { id: "default" },
    update: values,
    create: { id: "default", ...values },
  });

  await writeAuditLog({
    actor: admin,
    action: "settings.contact_update",
    entityType: "ContactSettings",
    entityId: "default",
    metadata: { fields: Object.keys(values).filter((key) => key !== "updatedById") },
    ip,
  });

  revalidatePath("/", "layout");
  return actionOk(undefined, "Contact details saved. The public website has been updated.");
}

export async function updateOrgProfileAction(input: OrgProfileInput): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  const parsed = orgProfileSchema.safeParse(input);
  if (!parsed.success) {
    return actionFail(firstFieldError(parsed.error), fieldErrorsFromZod(parsed.error));
  }

  const data = parsed.data;
  const values = {
    organisationName: data.organisationName,
    tagline: data.tagline,
    heroHeadline: data.heroHeadline,
    heroSubheadline: data.heroSubheadline,
    aboutIntro: data.aboutIntro,
    mission: data.mission,
    vision: data.vision,
    objectives: data.objectives,
    services: data.services,
    safeguardingProcedure: data.safeguardingProcedure,
    updatedById: admin.id,
  };

  await prisma.organisationProfile.upsert({
    where: { id: "default" },
    update: values,
    create: { id: "default", ...values },
  });

  await writeAuditLog({
    actor: admin,
    action: "settings.org_profile_update",
    entityType: "OrganisationProfile",
    entityId: "default",
    ip,
  });

  revalidatePath("/", "layout");
  return actionOk(undefined, "Organisation content saved. The public website has been updated.");
}

export async function createAdminAction(input: CreateAdminInput): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  if (admin.role !== "SUPER_ADMIN") {
    return actionFail("Only a super administrator can create administrator accounts.");
  }

  const parsed = createAdminSchema.safeParse(input);
  if (!parsed.success) {
    return actionFail(firstFieldError(parsed.error), fieldErrorsFromZod(parsed.error));
  }

  const name = parsed.data.name;
  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    return actionFail("An account with this email already exists.", {
      email: ["An account with this email already exists."],
    });
  }

  const passwordHash = await hashPassword(password);
  const created = await prisma.user.create({
    data: { name, email, passwordHash, role: "ADMIN", status: "ACTIVE" },
    select: { id: true, email: true },
  });

  await writeAuditLog({
    actor: admin,
    action: "admin.create",
    entityType: "User",
    entityId: created.id,
    metadata: { email: created.email },
    ip,
  });

  revalidatePath("/admin/settings");
  return actionOk(undefined, "Administrator account created.");
}

export async function setAdminStatusAction(
  adminId: string,
  suspend: boolean,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  if (admin.role !== "SUPER_ADMIN") {
    return actionFail("Only a super administrator can change administrator accounts.");
  }
  if (adminId === admin.id) {
    return actionFail("You cannot suspend your own account.");
  }

  const target = await prisma.user.findUnique({
    where: { id: adminId },
    select: { id: true, email: true, role: true, status: true },
  });
  if (!target || (target.role !== "ADMIN" && target.role !== "SUPER_ADMIN")) {
    return actionFail("Administrator not found.");
  }
  if (target.status === "DELETED") return actionFail("This account has been deleted.");

  if (suspend && target.role === "SUPER_ADMIN") {
    const activeSuperAdmins = await prisma.user.count({
      where: { role: "SUPER_ADMIN", status: "ACTIVE", deletedAt: null },
    });
    if (activeSuperAdmins <= 1) {
      return actionFail("At least one active super administrator is required.");
    }
  }

  await prisma.user.update({
    where: { id: target.id },
    data: {
      status: suspend ? "SUSPENDED" : "ACTIVE",
      sessionVersion: { increment: 1 },
    },
  });

  await writeAuditLog({
    actor: admin,
    action: suspend ? "admin.suspend" : "admin.reactivate",
    entityType: "User",
    entityId: target.id,
    ip,
  });

  revalidatePath("/admin/settings");
  return actionOk(undefined, suspend ? "Administrator suspended." : "Administrator reactivated.");
}
