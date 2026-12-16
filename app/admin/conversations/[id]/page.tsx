import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Mail, ShieldAlert, UserRound } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { getMessagesForConversation } from "@/lib/messaging/access";
import { serializeMessages } from "@/lib/messaging/serialize";
import { formatDateTime, initials } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { ChatView } from "@/components/messaging/chat-view";
import { ConversationControls } from "@/components/admin/conversation-controls";

export const metadata: Metadata = {
  title: "Conversation",
};

export default async function AdminConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true, status: true, createdAt: true } },
    },
  });
  if (!conversation) notFound();

  const [messages, flaggedBy] = await Promise.all([
    getMessagesForConversation(conversation.id),
    conversation.safeguardingFlaggedById
      ? prisma.user.findUnique({
          where: { id: conversation.safeguardingFlaggedById },
          select: { name: true, email: true },
        })
      : Promise.resolve(null),
  ]);

  const visitorName =
    conversation.type === "ANONYMOUS"
      ? conversation.anonLabel || "Anonymous visitor"
      : conversation.user?.name || conversation.user?.email || "Registered user";

  return (
    <>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/admin/conversations"
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to conversations
          </Link>
          <h1 className="mt-3 font-display text-2xl font-semibold text-primary-deep sm:text-3xl">
            Conversation with {visitorName}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant={conversation.type === "ANONYMOUS" ? "outline" : "purple"}>
              {conversation.type === "ANONYMOUS" ? "Anonymous" : "Registered"}
            </Badge>
            <StatusBadge status={conversation.status} />
            {conversation.safeguardingFlag ? (
              <Badge variant="red">
                <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                Safeguarding flag
              </Badge>
            ) : null}
            <span className="text-xs text-muted">
              Started {formatDateTime(conversation.createdAt)} · Last activity{" "}
              {formatDateTime(conversation.lastMessageAt)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_350px]">
        <div className="min-w-0">
          <ChatView
            viewer="admin"
            conversation={{
              id: conversation.id,
              type: conversation.type,
              status: conversation.status,
              safeguardingFlag: conversation.safeguardingFlag,
              userName: conversation.user?.name ?? null,
              userEmail: conversation.user?.email ?? null,
            }}
            initialMessages={serializeMessages(messages)}
          />
        </div>

        <aside className="space-y-5">
          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold text-primary-deep">Visitor</h2>
            {conversation.type === "REGISTERED" && conversation.user ? (
              <div className="mt-3 space-y-3 text-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-sm font-bold text-primary-deep">
                    {initials(conversation.user.name, conversation.user.email)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">
                      {conversation.user.name || "Unnamed member"}
                    </p>
                    <p className="flex items-center gap-1 truncate text-xs text-muted">
                      <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {conversation.user.email}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={conversation.user.status === "ACTIVE" ? "purple" : "red"}>
                    {conversation.user.status === "ACTIVE" ? "Active account" : "Suspended"}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-muted">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    Joined {formatDateTime(conversation.user.createdAt)}
                  </span>
                </div>
                <Link
                  href={`/admin/users/${conversation.user.id}`}
                  className={buttonStyles("secondary", "sm", "w-full")}
                >
                  <UserRound className="h-4 w-4" aria-hidden="true" />
                  View user profile
                </Link>
              </div>
            ) : (
              <div className="mt-3 text-sm leading-relaxed text-muted">
                <p>
                  This visitor chose to stay anonymous. Their identity is not stored, and the
                  conversation can only be reopened on their device or with their private access
                  code.
                </p>
                <p className="mt-2 text-xs">
                  Never ask an anonymous visitor to share personal details unless it is necessary to
                  keep them safe.
                </p>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="mb-4 font-display text-lg font-semibold text-primary-deep">
              Manage conversation
            </h2>
            <ConversationControls
              conversationId={conversation.id}
              initialStatus={conversation.status}
              initialFlag={conversation.safeguardingFlag}
              initialNote={conversation.safeguardingNote}
            />
            {conversation.safeguardingFlag && conversation.safeguardingFlaggedAt ? (
              <p className="mt-3 text-xs text-muted">
                Flagged {formatDateTime(conversation.safeguardingFlaggedAt)}
                {flaggedBy ? ` by ${flaggedBy.name || flaggedBy.email}` : ""}.
              </p>
            ) : null}
          </Card>
        </aside>
      </div>
    </>
  );
}
