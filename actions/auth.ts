"use server";

import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getAppUrl } from "@/lib/env";
import { getClientIp } from "@/lib/ip";
import { rateLimit, rateLimitMessage } from "@/lib/rate-limit";
import {
  createSessionToken,
  clearSessionCookie,
  getSession,
  requireUser,
  setSessionCookie,
  isAdminRole,
} from "@/lib/auth/session";
import {
  hashPassword,
  verifyDummyPassword,
  verifyPassword,
} from "@/lib/auth/password";
import { writeAuditLog } from "@/lib/audit";
import { buildPasswordResetEmail, sendEmail } from "@/lib/email";
import { actionFail, actionOk, type ActionResult } from "@/lib/action-result";
import { firstFieldError, fieldErrorsFromZod } from "@/lib/validation/common";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
  type ChangePasswordInput,
  type ForgotPasswordInput,
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
  type UpdateProfileInput,
} from "@/lib/validation/auth";
import { safeRedirectPath } from "@/lib/utils";

export async function registerAction(
  input: RegisterInput,
): Promise<ActionResult<{ redirectTo: string }>> {
  const ip = getClientIp(await headers());
  const limit = rateLimit(`register:${ip}`, 5, 60 * 60 * 1000);
  if (!limit.allowed) return actionFail(rateLimitMessage(limit.retryAfterSeconds));

  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return actionFail(firstFieldError(parsed.error), fieldErrorsFromZod(parsed.error));
  }

  const name = parsed.data.name;
  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    const message = "An account with this email already exists.";
    return actionFail(message, { email: [message] });
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: { name, email, passwordHash, role: "USER" },
    select: { id: true, email: true, name: true, role: true, sessionVersion: true },
  });

  await setSessionCookie(await createSessionToken(user));
  await writeAuditLog({
    actor: user,
    action: "auth.register",
    entityType: "User",
    entityId: user.id,
    ip,
  });

  return actionOk({ redirectTo: "/messages" }, "Welcome! Your account is ready.");
}

export async function loginAction(
  input: LoginInput,
): Promise<ActionResult<{ redirectTo: string }>> {
  const ip = getClientIp(await headers());
  const limit = rateLimit(`login:${ip}`, 20, 15 * 60 * 1000);
  if (!limit.allowed) return actionFail(rateLimitMessage(limit.retryAfterSeconds));

  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return actionFail(firstFieldError(parsed.error), fieldErrorsFromZod(parsed.error));
  }

  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;
  const next = parsed.data.next;
  const emailLimit = rateLimit(`login-email:${email}`, 10, 15 * 60 * 1000);
  if (!emailLimit.allowed) return actionFail(rateLimitMessage(emailLimit.retryAfterSeconds));

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    await verifyDummyPassword(password);
    return actionFail("Invalid email or password.");
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return actionFail("Invalid email or password.");
  }

  if (user.status === "SUSPENDED") {
    return actionFail("This account has been suspended. Please contact us for support.");
  }
  if (user.status !== "ACTIVE" || user.deletedAt) {
    return actionFail("Invalid email or password.");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await setSessionCookie(await createSessionToken(user));
  await writeAuditLog({
    actor: user,
    action: "auth.login",
    entityType: "User",
    entityId: user.id,
    ip,
  });

  const fallback = isAdminRole(user.role) ? "/admin" : "/messages";
  return actionOk({ redirectTo: safeRedirectPath(next, fallback) });
}

export async function logoutAction(): Promise<ActionResult> {
  const user = await getSession();
  await clearSessionCookie();
  if (user) {
    await writeAuditLog({
      actor: user,
      action: "auth.logout",
      entityType: "User",
      entityId: user.id,
    });
  }
  return actionOk();
}

export async function requestPasswordResetAction(
  input: ForgotPasswordInput,
): Promise<ActionResult> {
  const ip = getClientIp(await headers());
  const limit = rateLimit(`forgot:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) return actionFail(rateLimitMessage(limit.retryAfterSeconds));

  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return actionFail(firstFieldError(parsed.error), fieldErrorsFromZod(parsed.error));
  }

  const email = parsed.data.email.toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });

  if (user && user.status === "ACTIVE" && !user.deletedAt) {
    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");

    await prisma.$transaction([
      prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      }),
      prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      }),
    ]);

    const resetUrl = `${getAppUrl()}/reset-password?token=${encodeURIComponent(token)}`;
    await sendEmail({
      to: user.email,
      subject: "Reset your Voice of Our Children password",
      html: buildPasswordResetEmail(user.name, resetUrl),
      text: `Hello${user.name ? ` ${user.name}` : ""}, use this link within 1 hour to reset your password: ${resetUrl}`,
    });
  }

  return actionOk(
    undefined,
    "If an account exists for that email address, a password reset link is on its way.",
  );
}

export async function resetPasswordAction(input: ResetPasswordInput): Promise<ActionResult> {
  const ip = getClientIp(await headers());
  const limit = rateLimit(`reset:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) return actionFail(rateLimitMessage(limit.retryAfterSeconds));

  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return actionFail(firstFieldError(parsed.error), fieldErrorsFromZod(parsed.error));
  }

  const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (
    !record ||
    record.usedAt ||
    record.expiresAt.getTime() < Date.now() ||
    record.user.status !== "ACTIVE" ||
    record.user.deletedAt
  ) {
    return actionFail("This reset link is invalid or has expired. Please request a new one.");
  }

  const passwordHash = await hashPassword(parsed.data.password);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash, sessionVersion: { increment: 1 } },
    }),
    prisma.passwordResetToken.updateMany({
      where: { userId: record.userId, usedAt: null },
      data: { usedAt: new Date() },
    }),
  ]);

  await writeAuditLog({
    actor: { id: record.userId, email: record.user.email },
    action: "auth.password_reset",
    entityType: "User",
    entityId: record.userId,
    ip,
  });

  return actionOk(undefined, "Your password has been updated. You can now sign in.");
}

export async function updateProfileAction(input: UpdateProfileInput): Promise<ActionResult> {
  const user = await requireUser("/account");
  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return actionFail(firstFieldError(parsed.error), fieldErrorsFromZod(parsed.error));
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { name: parsed.data.name },
  });

  await writeAuditLog({
    actor: user,
    action: "account.profile_update",
    entityType: "User",
    entityId: user.id,
  });

  revalidatePath("/account");
  return actionOk(undefined, "Your profile has been updated.");
}

export async function changePasswordAction(input: ChangePasswordInput): Promise<ActionResult> {
  const user = await requireUser("/account");
  const ip = getClientIp(await headers());
  const limit = rateLimit(`change-password:${user.id}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) return actionFail(rateLimitMessage(limit.retryAfterSeconds));

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return actionFail(firstFieldError(parsed.error), fieldErrorsFromZod(parsed.error));
  }

  const record = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, email: true, role: true, passwordHash: true, sessionVersion: true },
  });
  if (!record) return actionFail("Account not found.");

  const valid = await verifyPassword(parsed.data.currentPassword, record.passwordHash);
  if (!valid) {
    return actionFail("Your current password is incorrect.", {
      currentPassword: ["Your current password is incorrect."],
    });
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  const updated = await prisma.user.update({
    where: { id: record.id },
    data: { passwordHash, sessionVersion: { increment: 1 } },
    select: { id: true, role: true, sessionVersion: true },
  });

  await setSessionCookie(
    await createSessionToken({
      id: updated.id,
      role: updated.role,
      sessionVersion: updated.sessionVersion,
    }),
  );

  await writeAuditLog({
    actor: user,
    action: "account.password_change",
    entityType: "User",
    entityId: user.id,
    ip,
  });

  return actionOk(undefined, "Your password has been changed. Other devices have been signed out.");
}
