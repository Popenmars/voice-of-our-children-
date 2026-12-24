import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getConversationForViewer, getMessagesForConversation } from "@/lib/messaging/access";
import { serializeMessages } from "@/lib/messaging/serialize";
import { ChatView } from "@/components/messaging/chat-view";
import { StartConversationButton } from "@/components/messaging/start-conversation-button";

export const metadata: Metadata = {
  title: "Conversation",
  robots: { index: false, follow: false },
};

export default async function RegisteredConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireUser(`/messages/${id}`);

  const access = await getConversationForViewer(id);
  if (!access || access.conversation.type !== "REGISTERED") notFound();

  const { conversation, viewer } = access;
  const messages = await getMessagesForConversation(conversation.id);
  const isAdmin = viewer.kind === "admin";

  return (
    <div className="md:flex md:h-full md:min-h-0 md:flex-col md:overflow-hidden">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={isAdmin ? `/admin/conversations/${conversation.id}` : "/messages"}
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {isAdmin ? "Back to admin conversation" : "Back to my messages"}
          </Link>
          <h1 className="mt-1.5 font-display text-2xl font-semibold text-primary-deep sm:text-3xl">
            Your conversation
          </h1>
        </div>
      </div>

      <div className="mt-4 grid min-h-0 flex-1 gap-4 md:mt-3 md:grid-cols-[minmax(0,1fr)_240px] md:grid-rows-[minmax(0,1fr)] md:overflow-hidden lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-6">
        <div className="min-h-0 min-w-0">
          <ChatView
            viewer={isAdmin ? "admin" : "user"}
            conversation={{
              id: conversation.id,
              type: conversation.type,
              status: conversation.status,
              safeguardingFlag: conversation.safeguardingFlag,
              userName: conversation.user?.name ?? null,
              userEmail: conversation.user?.email ?? null,
            }}
            initialMessages={serializeMessages(messages, viewer.kind)}
          />
        </div>

        <aside className="min-h-0 space-y-4 overflow-y-auto pr-0.5">
          <div className="rounded-2xl border border-danger/20 bg-danger-soft/60 p-5 text-sm leading-relaxed">
            <p className="flex items-center gap-2 font-semibold text-danger-dark">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              If you are in immediate danger
            </p>
            <p className="mt-1.5 text-muted">
              Do not wait for a reply here. Contact your local emergency services or a trusted
              adult straight away.
            </p>
          </div>

          {!isAdmin ? (
            <div className="rounded-2xl border border-line bg-white p-5 shadow-card">
              <h2 className="font-display text-lg font-semibold text-primary-deep">
                Something else on your mind?
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Start a new conversation whenever you are ready. Our team will see it separately.
              </p>
              <div className="mt-4">
                <StartConversationButton
                  mode="registered"
                  label="Start a new conversation"
                  variant="secondary"
                  size="sm"
                />
              </div>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
