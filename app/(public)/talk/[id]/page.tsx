import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import {
  findAnonymousTokenForHash,
} from "@/lib/auth/anonymous";
import { getConversationForViewer, getMessagesForConversation } from "@/lib/messaging/access";
import { serializeMessages } from "@/lib/messaging/serialize";
import { ChatView } from "@/components/messaging/chat-view";
import { AccessCodeCard } from "@/components/messaging/access-code-card";
import { StartConversationButton } from "@/components/messaging/start-conversation-button";

export const metadata: Metadata = {
  title: "Private conversation",
  robots: { index: false, follow: false },
};

export default async function AnonymousConversationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const access = await getConversationForViewer(id);
  if (!access || access.conversation.type !== "ANONYMOUS") notFound();

  const { conversation, viewer } = access;
  const messages = await getMessagesForConversation(conversation.id);
  const isAdmin = viewer.kind === "admin";
  const code = isAdmin ? null : await findAnonymousTokenForHash(conversation.anonTokenHash);

  return (
    <div className="md:flex md:h-[calc(100dvh-4.5rem)] md:flex-col md:overflow-hidden">
      <section className="shrink-0 border-b border-line bg-white">
        <div className="container-page py-5 md:py-3 lg:py-4">
          <Link
            href={isAdmin ? `/admin/conversations/${conversation.id}` : "/talk"}
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {isAdmin ? "Back to admin conversation" : "Back to Talk to us"}
          </Link>
          <h1 className="mt-1.5 font-display text-2xl font-semibold text-primary-deep sm:text-3xl">
            Your private conversation
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
            This space is just between you and our team. Take your time — you can add to it
            whenever you are ready.
          </p>
        </div>
      </section>

      <section className="container-page grid min-h-0 flex-1 gap-4 py-5 md:grid-cols-[minmax(0,1fr)_240px] md:grid-rows-[minmax(0,1fr)] md:overflow-hidden md:py-3 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6 lg:py-4">
        <div className="min-h-0 min-w-0">
          <ChatView
            viewer={isAdmin ? "admin" : "anonymous"}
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
          {code ? <AccessCodeCard code={code} /> : null}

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
                Need to talk about something else?
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                You can open a separate private conversation whenever you like.
              </p>
              <div className="mt-4">
                <StartConversationButton
                  mode="anonymous"
                  label="Start a new conversation"
                  variant="secondary"
                  size="sm"
                />
              </div>
            </div>
          ) : null}
        </aside>
      </section>
    </div>
  );
}
