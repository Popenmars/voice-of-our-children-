import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Heart,
  KeyRound,
  Lock,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { getAnonymousTokenHashes } from "@/lib/auth/anonymous";
import { formatDateTime } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { StartConversationButton } from "@/components/messaging/start-conversation-button";

export const metadata: Metadata = {
  title: "Talk to us privately",
  description:
    "Start a private, anonymous conversation with our team — no account, name or email needed.",
};

export default async function TalkPage() {
  const session = await getSession();
  if (session) redirect("/messages");

  const tokenHashes = await getAnonymousTokenHashes();
  const conversations =
    tokenHashes.length > 0
      ? await prisma.conversation.findMany({
          where: { type: "ANONYMOUS", anonTokenHash: { in: tokenHashes } },
          orderBy: { lastMessageAt: "desc" },
          take: 5,
          select: {
            id: true,
            status: true,
            lastMessageAt: true,
            lastMessagePreview: true,
            adminUnreadCount: true,
            createdAt: true,
          },
        })
      : [];

  return (
    <>
      <section className="relative overflow-hidden border-b border-line bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-primary-soft blur-3xl"
        />
        <div className="container-page relative grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-cream px-3.5 py-1.5 text-xs font-semibold text-primary-deep">
              <Lock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Private &amp; anonymous
            </span>
            <h1 className="mt-5 font-display text-4xl font-semibold leading-tight text-primary-deep sm:text-5xl">
              Talk to us. No name needed.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Share what is on your mind in your own words, at your own pace. You can write, send a
              voice note or attach a file. A member of our team will reply here.
            </p>
            <div className="mt-7 grid gap-2.5 text-sm text-muted">
              <span className="inline-flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-primary" aria-hidden="true" />
                No account, name or email address required
              </span>
              <span className="inline-flex items-center gap-2">
                <Heart className="h-4 w-4 text-danger" aria-hidden="true" />
                You choose how much to share, and you can stop at any time
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-gold" aria-hidden="true" />
                Replies come from our trained team, not automated bots
              </span>
            </div>
          </div>

          <Card className="p-6 sm:p-7">
            <h2 className="font-display text-2xl font-semibold text-primary-deep">
              Start a private conversation
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              A private space will open straight away. Keep the access code that appears so you can
              return later — even on another device.
            </p>
            <div className="mt-5">
              <StartConversationButton
                mode="anonymous"
                label="Start a private conversation"
                size="lg"
                className="w-full"
              />
            </div>
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4 text-xs text-muted">
              <Link
                href="/talk/resume"
                className="inline-flex items-center gap-1.5 font-semibold text-primary hover:text-primary-dark"
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                I already have an access code
              </Link>
              <span>One tap to leave this page</span>
            </div>
          </Card>
        </div>
      </section>

      <section className="container-page grid gap-8 py-12 lg:grid-cols-[1.15fr_0.85fr] lg:py-14">
        <div className="space-y-6">
          {conversations.length > 0 ? (
            <Card className="p-6 sm:p-7">
              <h2 className="font-display text-xl font-semibold text-primary-deep">
                Your conversations on this device
              </h2>
              <p className="mt-1.5 text-sm text-muted">
                We remember these on this browser only. Open one to read replies and continue.
              </p>
              <ul className="mt-4 space-y-2.5">
                {conversations.map((conversation) => (
                  <li key={conversation.id}>
                    <Link
                      href={`/talk/${conversation.id}`}
                      className="flex items-center justify-between gap-4 rounded-xl border border-line bg-cream/40 px-4 py-3 transition-colors hover:border-primary/30 hover:bg-primary-soft/40"
                    >
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                          Conversation from {formatDateTime(conversation.createdAt)}
                          <StatusBadge status={conversation.status} />
                          {conversation.adminUnreadCount > 0 ? (
                            <Badge variant="red">{conversation.adminUnreadCount} new reply</Badge>
                          ) : null}
                        </p>
                        <p className="mt-1 truncate text-sm text-muted">
                          {conversation.lastMessagePreview ?? "No messages yet"}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-3">
            {[
              {
                title: "You are in control",
                description:
                  "You do not have to share your name, school or anything you are not ready to share. You can end the conversation whenever you want.",
              },
              {
                title: "We take safety seriously",
                description:
                  "If you tell us you or someone else is at risk, our safeguarding team may need to act to keep you safe. We will be honest with you about this.",
              },
              {
                title: "Want to keep a record?",
                description:
                  "Create a free account instead and all your conversations stay in one place, protected by your own password.",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-line bg-white p-5 shadow-card">
                <h3 className="font-display text-lg font-semibold text-primary-deep">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-2xl border border-danger/20 bg-danger-soft/60 p-5 text-sm leading-relaxed">
            <p className="flex items-center gap-2 font-semibold text-danger-dark">
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              If you are in immediate danger
            </p>
            <p className="mt-1.5 text-muted">
              This service is not an emergency line and is not monitored around the clock. Please
              contact your local emergency services or a trusted adult straight away.
            </p>
          </div>

          <Card className="p-5">
            <h2 className="font-display text-lg font-semibold text-primary-deep">
              Prefer an account?
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              With an account you can start conversations from any device, see replies in one
              place and keep your history.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/register" className={buttonStyles("secondary", "sm")}>
                Create an account
              </Link>
              <Link href="/login" className={buttonStyles("ghost", "sm")}>
                Sign in
              </Link>
            </div>
          </Card>
        </div>
      </section>
    </>
  );
}
