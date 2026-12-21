import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle, Search, ShieldAlert, Trash2 } from "lucide-react";
import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime, truncate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/feedback";
import { AdminPageHeader } from "@/components/admin/page-header";

export const metadata: Metadata = {
  title: "Conversations",
};

const PAGE_SIZE = 20;

type Props = {
  searchParams: Promise<{
    status?: string;
    type?: string;
    flagged?: string;
    deleted?: string;
    q?: string;
    page?: string;
  }>;
};

export default async function AdminConversationsPage({ searchParams }: Props) {
  await requireAdmin();
  const params = await searchParams;

  const status =
    params.status === "OPEN" || params.status === "PENDING" || params.status === "RESOLVED"
      ? params.status
      : undefined;
  const type =
    params.type === "ANONYMOUS" || params.type === "REGISTERED" ? params.type : undefined;
  const flagged = params.flagged === "1";
  const deleted = params.deleted === "1";
  const query = (params.q ?? "").trim();
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const where: Prisma.ConversationWhereInput = {
    ...(status ? { status } : {}),
    ...(type ? { type } : {}),
    ...(flagged ? { safeguardingFlag: true } : {}),
    ...(deleted ? { userDeletedAt: { not: null } } : {}),
    ...(query
      ? {
          OR: [
            { lastMessagePreview: { contains: query, mode: "insensitive" } },
            { anonLabel: { contains: query, mode: "insensitive" } },
            { user: { is: { name: { contains: query, mode: "insensitive" } } } },
            { user: { is: { email: { contains: query, mode: "insensitive" } } } },
            { id: query },
          ],
        }
      : {}),
  };

  const [total, pendingDeletionNotices] = await Promise.all([
    prisma.conversation.count({ where }),
    prisma.conversation.count({
      where: { userDeletedAt: { not: null }, adminDeletionNoticeReadAt: null },
    }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const conversations = await prisma.conversation.findMany({
    where,
    orderBy: [{ lastMessageAt: "desc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  });

  const buildHref = (overrides: Record<string, string | undefined>) => {
    const merged: Record<string, string | undefined> = {
      status,
      type,
      flagged: flagged ? "1" : undefined,
      deleted: deleted ? "1" : undefined,
      q: query || undefined,
      page: undefined,
      ...overrides,
    };
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(merged)) {
      if (value) search.set(key, value);
    }
    const queryString = search.toString();
    return queryString ? `/admin/conversations?${queryString}` : "/admin/conversations";
  };

  const statusTabs: { label: string; value: "OPEN" | "PENDING" | "RESOLVED" | undefined }[] = [
    { label: "All statuses", value: undefined },
    { label: "Open", value: "OPEN" },
    { label: "Pending", value: "PENDING" },
    { label: "Resolved", value: "RESOLVED" },
  ];

  const typeTabs: { label: string; value: "ANONYMOUS" | "REGISTERED" | undefined }[] = [
    { label: "All types", value: undefined },
    { label: "Anonymous", value: "ANONYMOUS" },
    { label: "Registered", value: "REGISTERED" },
  ];

  return (
    <>
      <AdminPageHeader
        title="Conversations"
        description="Every private conversation with children, young people and account holders. Unread and safeguarding-flagged conversations appear first when you filter for them."
      />

      {pendingDeletionNotices > 0 ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-danger/25 bg-danger-soft px-4 py-3 text-sm font-semibold text-danger-dark">
          <span className="inline-flex items-center gap-2">
            <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {pendingDeletionNotices} conversation{pendingDeletionNotices === 1 ? "" : "s"} deleted
            by user{pendingDeletionNotices === 1 ? "" : "s"} need
            {pendingDeletionNotices === 1 ? "s" : ""} review.
          </span>
          {!deleted ? (
            <Link
              href={buildHref({ deleted: "1", page: undefined })}
              className="text-xs font-bold uppercase tracking-wide underline underline-offset-4"
            >
              Review now
            </Link>
          ) : null}
        </div>
      ) : null}

      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          {statusTabs.map((tab) => (
            <Link
              key={tab.label}
              href={buildHref({ status: tab.value })}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                status === tab.value
                  ? "border-primary bg-primary text-white"
                  : "border-line bg-white text-ink hover:border-primary/40",
              )}
            >
              {tab.label}
            </Link>
          ))}
          <span className="mx-1 hidden h-5 w-px bg-line sm:block" aria-hidden="true" />
          {typeTabs.map((tab) => (
            <Link
              key={tab.label}
              href={buildHref({ type: tab.value })}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                type === tab.value
                  ? "border-primary bg-primary text-white"
                  : "border-line bg-white text-ink hover:border-primary/40",
              )}
            >
              {tab.label}
            </Link>
          ))}
          <span className="mx-1 hidden h-5 w-px bg-line sm:block" aria-hidden="true" />
          <Link
            href={buildHref({ flagged: flagged ? undefined : "1" })}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
              flagged
                ? "border-danger bg-danger text-white"
                : "border-line bg-white text-ink hover:border-danger/50",
            )}
          >
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Safeguarding only
          </Link>
          <Link
            href={buildHref({ deleted: deleted ? undefined : "1" })}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
              deleted
                ? "border-danger bg-danger text-white"
                : "border-line bg-white text-ink hover:border-danger/50",
            )}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Deleted by users
          </Link>
        </div>

        <form
          method="get"
          action="/admin/conversations"
          className="mt-4 flex flex-wrap items-center gap-2"
          role="search"
        >
          {status ? <input type="hidden" name="status" value={status} /> : null}
          {type ? <input type="hidden" name="type" value={type} /> : null}
          {flagged ? <input type="hidden" name="flagged" value="1" /> : null}
          {deleted ? <input type="hidden" name="deleted" value="1" /> : null}
          <Input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search by message text, visitor name, email or conversation ID"
            className="h-10 max-w-md flex-1"
            aria-label="Search conversations"
          />
          <Button type="submit" variant="secondary" size="sm">
            <Search className="h-4 w-4" aria-hidden="true" />
            Search
          </Button>
        </form>
      </Card>

      <div className="mt-5">
        {conversations.length === 0 ? (
          <EmptyState
            icon={<MessageCircle className="h-5 w-5" aria-hidden="true" />}
            title="No conversations found"
            description="Try clearing your filters or wait for a new conversation to arrive."
          />
        ) : (
          <ul className="space-y-3">
            {conversations.map((conversation) => (
              <li key={conversation.id}>
                <Link
                  href={`/admin/conversations/${conversation.id}`}
                  className="block rounded-2xl border border-line bg-white p-4 shadow-card transition-colors hover:border-primary/30 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-ink">
                          {conversation.type === "ANONYMOUS"
                            ? conversation.anonLabel || "Anonymous visitor"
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
                      {conversation.type === "REGISTERED" && conversation.user?.email ? (
                        <p className="mt-1 text-xs text-muted">{conversation.user.email}</p>
                      ) : null}
                      <p className="mt-2 text-sm leading-relaxed text-muted">
                        {truncate(conversation.lastMessagePreview ?? "No messages yet", 180)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right text-xs text-muted">
                      <p className="font-semibold text-ink">
                        {formatDateTime(conversation.lastMessageAt)}
                      </p>
                      <p className="mt-0.5">Started {formatDateTime(conversation.createdAt)}</p>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <p>
          Showing {conversations.length} of {total} {total === 1 ? "conversation" : "conversations"}
        </p>
        {totalPages > 1 ? (
          <nav aria-label="Conversation pages" className="flex items-center gap-2">
            {page > 1 ? (
              <Link
                href={buildHref({ page: page - 1 > 1 ? String(page - 1) : undefined })}
                className={buttonStyles("secondary", "sm")}
              >
                Previous
              </Link>
            ) : null}
            <span className="px-2 text-sm font-medium">
              Page {page} of {totalPages}
            </span>
            {page < totalPages ? (
              <Link
                href={buildHref({ page: String(page + 1) })}
                className={buttonStyles("secondary", "sm")}
              >
                Next
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    </>
  );
}
