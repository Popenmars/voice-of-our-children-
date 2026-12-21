import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/utils";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { StartConversationButton } from "@/components/messaging/start-conversation-button";
import { DeleteConversationButton } from "@/components/messaging/delete-conversation-button";

export const metadata: Metadata = {
  title: "My messages",
  description: "Your private conversations with our team.",
};

export default async function MessagesPage() {
  const user = await requireUser("/messages");

  const conversations = await prisma.conversation.findMany({
    where: { userId: user.id, type: "REGISTERED", userDeletedAt: null },
    orderBy: { lastMessageAt: "desc" },
    take: 50,
    select: {
      id: true,
      status: true,
      safeguardingFlag: true,
      lastMessageAt: true,
      lastMessagePreview: true,
      userUnreadCount: true,
      createdAt: true,
      _count: { select: { messages: true } },
    },
  });

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">My messages</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-primary-deep sm:text-4xl">
            Your conversations
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Reply to our team, start a new conversation or read past messages. Everything here is
            private to you and our support team.
          </p>
        </div>
        <StartConversationButton
          mode="registered"
          label="Start a new conversation"
          size="md"
        />
      </div>

      <div className="mt-8">
        {conversations.length === 0 ? (
          <EmptyState
            icon={<MessageCircle className="h-5 w-5" aria-hidden="true" />}
            title="You have not started a conversation yet"
            description="When you are ready, open a private conversation with our team. You can write, record a voice note or attach a file."
            action={<StartConversationButton mode="registered" label="Start a conversation" />}
          />
        ) : (
          <ul className="space-y-3">
            {conversations.map((conversation) => (
              <li
                key={conversation.id}
                className="flex items-center gap-2 rounded-2xl border border-line bg-white p-3 pr-4 shadow-card transition-colors hover:border-primary/30 sm:p-4 sm:pr-5"
              >
                <Link
                  href={`/messages/${conversation.id}`}
                  className="flex min-w-0 flex-1 items-center justify-between gap-4 rounded-xl p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-lg font-semibold text-primary-deep">
                        Conversation started {formatDateTime(conversation.createdAt)}
                      </p>
                      <StatusBadge status={conversation.status} />
                      {conversation.userUnreadCount > 0 ? (
                        <Badge variant="red">
                          {conversation.userUnreadCount} new{" "}
                          {conversation.userUnreadCount === 1 ? "reply" : "replies"}
                        </Badge>
                      ) : null}
                      {conversation.safeguardingFlag ? (
                        <Badge variant="gold">Priority support</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1.5 truncate text-sm text-muted">
                      {conversation.lastMessagePreview ?? "No messages yet"}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Last activity {formatDateTime(conversation.lastMessageAt)} ·{" "}
                      {conversation._count.messages}{" "}
                      {conversation._count.messages === 1 ? "message" : "messages"}
                    </p>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                </Link>
                <DeleteConversationButton conversationId={conversation.id} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
