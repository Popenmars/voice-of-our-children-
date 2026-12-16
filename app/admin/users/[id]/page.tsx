import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock, Mail, MessageCircle, Settings, UserRound } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime, initials, truncate } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { UserControls } from "@/components/admin/user-controls";

export const metadata: Metadata = {
  title: "User profile",
};

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
      lastLoginAt: true,
      deletedAt: true,
      _count: { select: { conversations: true, messages: true } },
    },
  });
  if (!user) notFound();

  const [conversations, auditLogs] = await Promise.all([
    prisma.conversation.findMany({
      where: { userId: user.id },
      orderBy: { lastMessageAt: "desc" },
      take: 8,
      select: {
        id: true,
        status: true,
        safeguardingFlag: true,
        lastMessageAt: true,
        lastMessagePreview: true,
        adminUnreadCount: true,
      },
    }),
    prisma.auditLog.findMany({
      where: { OR: [{ entityId: user.id }, { actorId: user.id }] },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: {
        id: true,
        actorEmail: true,
        action: true,
        entityType: true,
        createdAt: true,
      },
    }),
  ]);

  const displayName = user.name || "Unnamed member";
  const isMember = user.role === "USER";

  return (
    <>
      <Link
        href="/admin/users"
        className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to users
      </Link>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-lg font-bold text-white">
            {initials(user.name, user.email)}
          </span>
          <div>
            <h1 className="font-display text-2xl font-semibold text-primary-deep sm:text-3xl">
              {displayName}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {user.email}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge variant={user.role === "USER" ? "neutral" : "gold"}>
                {user.role === "SUPER_ADMIN"
                  ? "Super admin"
                  : user.role === "ADMIN"
                    ? "Admin"
                    : "Member"}
              </Badge>
              <StatusBadge status={user.status} />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-primary-deep">Account details</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  Joined
                </dt>
                <dd className="mt-1 font-semibold text-ink">{formatDateTime(user.createdAt)}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Last sign-in
                </dt>
                <dd className="mt-1 font-semibold text-ink">
                  {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Never"}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Conversations
                </dt>
                <dd className="mt-1 font-semibold text-ink">{user._count.conversations}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Messages sent
                </dt>
                <dd className="mt-1 font-semibold text-ink">{user._count.messages}</dd>
              </div>
            </dl>
            {user.deletedAt ? (
              <p className="mt-4 rounded-xl border border-line bg-cream/60 px-3.5 py-2.5 text-xs text-muted">
                Account deleted on {formatDateTime(user.deletedAt)}.
              </p>
            ) : null}
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold text-primary-deep">
                Recent conversations
              </h2>
              <Link
                href={`/admin/conversations?type=REGISTERED&q=${encodeURIComponent(user.email)}`}
                className="text-xs font-semibold text-primary hover:text-primary-dark"
              >
                View all
              </Link>
            </div>
            {conversations.length === 0 ? (
              <p className="mt-4 text-sm text-muted">This account has not started any conversations.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {conversations.map((conversation) => (
                  <li key={conversation.id}>
                    <Link
                      href={`/admin/conversations/${conversation.id}`}
                      className="flex items-start justify-between gap-4 py-3 transition-colors hover:bg-cream/40"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={conversation.status} />
                          {conversation.safeguardingFlag ? (
                            <Badge variant="red">Safeguarding</Badge>
                          ) : null}
                          {conversation.adminUnreadCount > 0 ? (
                            <Badge variant="gold">{conversation.adminUnreadCount} unread</Badge>
                          ) : null}
                        </div>
                        <p className="mt-1 truncate text-sm text-muted">
                          {truncate(conversation.lastMessagePreview ?? "No messages yet", 120)}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-muted">
                        {formatDateTime(conversation.lastMessageAt)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-primary-deep">Activity log</h2>
            {auditLogs.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No recorded activity for this account.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {auditLogs.map((log) => (
                  <li key={log.id} className="flex items-start justify-between gap-4 rounded-lg bg-cream/60 px-3 py-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{log.action}</p>
                      <p className="truncate text-xs text-muted">
                        {log.actorEmail ?? "System"} · {log.entityType}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-muted">{formatDateTime(log.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <aside>
          <Card className="p-5">
            <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold text-primary-deep">
              <UserRound className="h-4 w-4" aria-hidden="true" />
              Account management
            </h2>
            {isMember ? (
              <UserControls userId={user.id} status={user.status} displayName={displayName} />
            ) : (
              <div className="space-y-3 text-sm leading-relaxed text-muted">
                <p>
                  Administrator accounts cannot be suspended or deleted here. Manage them in
                  Settings.
                </p>
                <Link href="/admin/settings" className={buttonStyles("secondary", "sm", "w-full")}>
                  <Settings className="h-4 w-4" aria-hidden="true" />
                  Go to settings
                </Link>
              </div>
            )}
          </Card>
        </aside>
      </div>
    </>
  );
}
