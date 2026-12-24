import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, MessageCircle, ShieldCheck, UserRound } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser, isAdminRole } from "@/lib/auth/session";
import { formatDate, initials } from "@/lib/utils";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { ProfileForm } from "@/components/account/profile-form";
import { ChangePasswordForm } from "@/components/account/change-password-form";
import { ChatEffectsSetting } from "@/components/messaging/chat-effects-setting";
import { LogoutButton } from "@/components/layout/logout-button";

export const metadata: Metadata = {
  title: "My account",
  description: "Manage your profile and password.",
};

export default async function AccountPage() {
  const session = await requireUser("/account");

  const [record, conversationCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        lastLoginAt: true,
      },
    }),
    prisma.conversation.count({ where: { userId: session.id } }),
  ]);

  if (!record) {
    return (
      <div className="mx-auto max-w-xl text-center">
        <h1 className="font-display text-3xl font-semibold text-primary-deep">
          Account not found
        </h1>
        <p className="mt-2 text-sm text-muted">Please sign in again to continue.</p>
      </div>
    );
  }

  const displayName = record.name || record.email;
  const isAdmin = isAdminRole(record.role);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-lg font-bold text-white">
            {initials(record.name, record.email)}
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">My account</p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-primary-deep sm:text-4xl">
              {displayName}
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/messages" className={buttonStyles("primary", "md")}>
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            My messages
          </Link>
          {isAdmin ? (
            <Link href="/admin" className={buttonStyles("gold", "md")}>
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Admin dashboard
            </Link>
          ) : null}
          <LogoutButton variant="secondary" size="md" />
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <Card className="p-6 sm:p-7">
            <CardHeader
              title="Profile"
              description="Update how our team sees you when you message from your account."
            />
            <div className="mt-5">
              <ProfileForm defaultName={record.name ?? ""} />
            </div>
          </Card>

          <Card className="p-6 sm:p-7">
            <CardHeader
              title="Password"
              description="Changing your password signs you out of all other devices."
            />
            <div className="mt-5">
              <ChangePasswordForm />
            </div>
          </Card>

          <Card className="p-6 sm:p-7">
            <CardHeader
              title="Chat preferences"
              description="Control how messages and typing look for you."
            />
            <div className="mt-5">
              <ChatEffectsSetting />
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="font-display text-lg font-semibold text-primary-deep">
              Account details
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="inline-flex items-center gap-2 text-muted">
                  <UserRound className="h-4 w-4" aria-hidden="true" />
                  Email
                </dt>
                <dd className="truncate font-semibold text-ink">{record.email}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="inline-flex items-center gap-2 text-muted">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  Member since
                </dt>
                <dd className="font-semibold text-ink">{formatDate(record.createdAt)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Account type</dt>
                <dd>
                  <Badge variant={isAdmin ? "gold" : "purple"}>
                    {isAdmin ? "Administrator" : "Member"}
                  </Badge>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Conversations</dt>
                <dd className="font-semibold text-ink">{conversationCount}</dd>
              </div>
            </dl>
          </Card>

          <div className="rounded-2xl border border-gold/40 bg-gold-soft/70 p-5 text-sm leading-relaxed text-muted">
            <p className="font-semibold text-primary-deep">Prefer to stay anonymous?</p>
            <p className="mt-1.5">
              You can always start a private conversation without signing in.
            </p>
            <Link href="/talk" className={buttonStyles("secondary", "sm", "mt-4")}>
              Talk to us anonymously
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
