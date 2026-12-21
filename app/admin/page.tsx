import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Mail,
  Megaphone,
  MessageCircle,
  Plus,
  Settings,
  ShieldAlert,
  Trash2,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime, truncate } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { AdminPageHeader } from "@/components/admin/page-header";

export const metadata: Metadata = {
  title: "Overview",
};

export default async function AdminOverviewPage() {
  const admin = await requireAdmin();

  const [
    openConversations,
    unreadConversations,
    flaggedConversations,
    deletionNotices,
    newEnquiries,
    activeUsers,
    publishedStories,
    draftStories,
    publishedAnnouncements,
    recentConversations,
    recentAudit,
  ] = await Promise.all([
    prisma.conversation.count({ where: { status: "OPEN" } }),
    prisma.conversation.count({ where: { adminUnreadCount: { gt: 0 } } }),
    prisma.conversation.count({ where: { safeguardingFlag: true, status: { not: "RESOLVED" } } }),
    prisma.conversation.count({
      where: { userDeletedAt: { not: null }, adminDeletionNoticeReadAt: null },
    }),
    prisma.contactEnquiry.count({ where: { status: "NEW" } }),
    prisma.user.count({ where: { role: "USER", status: "ACTIVE", deletedAt: null } }),
    prisma.story.count({ where: { status: "PUBLISHED" } }),
    prisma.story.count({ where: { status: "DRAFT" } }),
    prisma.announcement.count({ where: { status: "PUBLISHED" } }),
    prisma.conversation.findMany({
      orderBy: { lastMessageAt: "desc" },
      take: 6,
      include: { user: { select: { name: true, email: true } } },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        actorEmail: true,
        action: true,
        entityType: true,
        createdAt: true,
      },
    }),
  ]);

  const stats = [
    {
      label: "Open conversations",
      value: openConversations,
      hint: `${unreadConversations} with unread messages`,
      icon: MessageCircle,
      href: "/admin/conversations?status=OPEN",
    },
    {
      label: "Safeguarding flags",
      value: flaggedConversations,
      hint: "Flagged & not resolved",
      icon: ShieldAlert,
      href: "/admin/conversations?flagged=1",
      accent: flaggedConversations > 0,
    },
    {
      label: "New enquiries",
      value: newEnquiries,
      hint: "From the contact form",
      icon: Mail,
      href: "/admin/enquiries?status=NEW",
    },
    {
      label: "Registered users",
      value: activeUsers,
      hint: "Active member accounts",
      icon: Users,
      href: "/admin/users?role=USER",
    },
    {
      label: "Published stories",
      value: publishedStories,
      hint: `${draftStories} draft ${draftStories === 1 ? "story" : "stories"}`,
      icon: BookOpen,
      href: "/admin/stories",
    },
    {
      label: "Announcements",
      value: publishedAnnouncements,
      hint: "Published updates",
      icon: Megaphone,
      href: "/admin/announcements",
    },
  ];

  return (
    <>
      <AdminPageHeader
        title={`Welcome back${admin.name ? `, ${admin.name.split(" ")[0]}` : ""}`}
        description="Here is what is happening across conversations, stories and enquiries today."
      />

      {deletionNotices > 0 ? (
        <Link
          href="/admin/conversations?deleted=1"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger/30 bg-danger-soft px-4 py-3.5 text-sm text-danger-dark shadow-card transition-colors hover:border-danger/50 sm:px-5"
        >
          <span className="inline-flex items-center gap-2 font-semibold">
            <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {deletionNotices} conversation{deletionNotices === 1 ? "" : "s"} deleted by{" "}
            {deletionNotices === 1 ? "a user" : "users"} — review the record
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide">
            View
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="group rounded-2xl border border-line bg-white p-5 shadow-card transition-colors hover:border-primary/30"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
                    {stat.label}
                  </p>
                  <p
                    className={
                      stat.accent && stat.value > 0
                        ? "mt-2 font-display text-4xl font-semibold text-danger"
                        : "mt-2 font-display text-4xl font-semibold text-primary-deep"
                    }
                  >
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs text-muted">{stat.hint}</p>
                </div>
                <span
                  className={
                    stat.accent && stat.value > 0
                      ? "flex h-11 w-11 items-center justify-center rounded-2xl bg-danger-soft text-danger"
                      : "flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary"
                  }
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-primary-deep">
                Recent conversations
              </h2>
              <p className="mt-1 text-sm text-muted">
                The latest messages from anonymous visitors and registered users.
              </p>
            </div>
            <Link href="/admin/conversations" className={buttonStyles("secondary", "sm")}>
              View all
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {recentConversations.length === 0 ? (
            <p className="mt-5 rounded-xl border border-dashed border-line bg-cream/50 px-4 py-8 text-center text-sm text-muted">
              No conversations yet. They will appear here as soon as someone reaches out.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {recentConversations.map((conversation) => (
                <li key={conversation.id}>
                  <Link
                    href={`/admin/conversations/${conversation.id}`}
                    className="flex items-start justify-between gap-4 py-3.5 transition-colors hover:bg-cream/40"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-ink">
                          {conversation.type === "ANONYMOUS"
                            ? "Anonymous visitor"
                            : conversation.user?.name || conversation.user?.email || "Registered user"}
                        </span>
                        <Badge variant={conversation.type === "ANONYMOUS" ? "outline" : "purple"}>
                          {conversation.type === "ANONYMOUS" ? "Anonymous" : "Registered"}
                        </Badge>
                        <StatusBadge status={conversation.status} />
                        {conversation.safeguardingFlag ? (
                          <Badge variant="red">
                            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                            Safeguarding
                          </Badge>
                        ) : null}
                        {conversation.userDeletedAt ? (
                          <Badge variant="red">
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            Deleted by user
                          </Badge>
                        ) : null}
                        {conversation.adminUnreadCount > 0 ? (
                          <Badge variant="gold">{conversation.adminUnreadCount} unread</Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 truncate text-sm text-muted">
                        {conversation.lastMessagePreview ?? "No messages yet"}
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

        <div className="space-y-6">
          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-primary-deep">
              Quick actions
            </h2>
            <div className="mt-4 flex flex-col gap-2">
              <Link href="/admin/conversations?status=OPEN" className={buttonStyles("primary", "sm", "justify-start")}>
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Open conversations
              </Link>
              <Link href="/admin/stories/new" className={buttonStyles("secondary", "sm", "justify-start")}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Write a new story
              </Link>
              <Link href="/admin/announcements/new" className={buttonStyles("secondary", "sm", "justify-start")}>
                <Megaphone className="h-4 w-4" aria-hidden="true" />
                New announcement
              </Link>
              <Link href="/admin/enquiries?status=NEW" className={buttonStyles("secondary", "sm", "justify-start")}>
                <Mail className="h-4 w-4" aria-hidden="true" />
                New enquiries
              </Link>
              <Link href="/admin/settings" className={buttonStyles("ghost", "sm", "justify-start")}>
                <Settings className="h-4 w-4" aria-hidden="true" />
                Website &amp; contact settings
              </Link>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold text-primary-deep">
                Recent activity
              </h2>
              <Link
                href="/admin/audit-logs"
                className="text-xs font-semibold text-primary hover:text-primary-dark"
              >
                View logs
              </Link>
            </div>
            {recentAudit.length === 0 ? (
              <p className="mt-4 text-sm text-muted">No recorded activity yet.</p>
            ) : (
              <ul className="mt-3 space-y-2.5 text-sm">
                {recentAudit.map((log) => (
                  <li key={log.id} className="rounded-lg bg-cream/60 px-3 py-2">
                    <p className="font-semibold text-ink">{log.action}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {truncate(log.actorEmail ?? "System", 40)} · {log.entityType} ·{" "}
                      {formatDateTime(log.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
