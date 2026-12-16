"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, ShieldAlert } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { MessageBubble } from "@/components/messaging/message-bubble";
import { Composer } from "@/components/messaging/composer";
import type { ClientMessage } from "@/lib/messaging/serialize";

export type ChatViewer = "user" | "anonymous" | "admin";

export type ChatConversation = {
  id: string;
  type: "ANONYMOUS" | "REGISTERED";
  status: "OPEN" | "PENDING" | "RESOLVED";
  safeguardingFlag: boolean;
  userName?: string | null;
  userEmail?: string | null;
};

type ChatViewProps = {
  viewer: ChatViewer;
  conversation: ChatConversation;
  initialMessages: ClientMessage[];
};

function dayLabel(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return formatDate(date);
}

export function ChatView({ viewer, conversation, initialMessages }: ChatViewProps) {
  const [messages, setMessages] = useState<ClientMessage[]>(initialMessages);
  const [status, setStatus] = useState(conversation.status);
  const [connection, setConnection] = useState<"connecting" | "live" | "polling">(() =>
    typeof EventSource === "undefined" ? "polling" : "connecting",
  );
  const [refreshError, setRefreshError] = useState(false);

  const listRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const lastCreatedAtRef = useRef<string | null>(
    initialMessages.length > 0 ? initialMessages[initialMessages.length - 1].createdAt : null,
  );
  const sseConnectedRef = useRef(false);

  const isAdmin = viewer === "admin";
  const ownFrom: "user" | "admin" = isAdmin ? "admin" : "user";
  const otherLabel = isAdmin
    ? conversation.type === "ANONYMOUS"
      ? "Anonymous visitor"
      : conversation.userName || conversation.userEmail || "Registered user"
    : "Our team";

  const mergeMessages = useCallback((incoming: ClientMessage[]) => {
    setMessages((previous) => {
      if (incoming.length === 0) return previous;
      const map = new Map(previous.map((message) => [message.id, message]));
      for (const message of incoming) map.set(message.id, message);
      return [...map.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    });
  }, []);

  const refresh = useCallback(
    async (options: { full?: boolean } = {}) => {
      try {
        const params = new URLSearchParams();
        if (!options.full && lastCreatedAtRef.current) {
          params.set("after", lastCreatedAtRef.current);
        }
        const query = params.toString();
        const response = await fetch(
          `/api/conversations/${conversation.id}/messages${query ? `?${query}` : ""}`,
          { cache: "no-store" },
        );
        if (!response.ok) {
          if (response.status !== 404 && response.status !== 401) setRefreshError(true);
          return;
        }
        const payload = (await response.json()) as {
          ok?: boolean;
          data?: {
            messages?: ClientMessage[];
            conversation?: { status?: ChatConversation["status"] };
          };
        };
        if (payload.ok && payload.data) {
          setRefreshError(false);
          if (payload.data.messages?.length) mergeMessages(payload.data.messages);
          if (payload.data.conversation?.status) setStatus(payload.data.conversation.status);
        }
      } catch {
        setRefreshError(true);
      }
    },
    [conversation.id, mergeMessages],
  );

  useEffect(() => {
    const last = messages[messages.length - 1];
    lastCreatedAtRef.current = last ? last.createdAt : null;
  }, [messages]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refresh({ full: true });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  // Real-time stream (SSE) with automatic reconnection
  useEffect(() => {
    if (typeof EventSource === "undefined") return;

    const source = new EventSource("/api/messaging/stream");

    source.onopen = () => {
      sseConnectedRef.current = true;
      setConnection("live");
    };

    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as { type?: string; conversationId?: string };
        if (data.type === "connected") {
          sseConnectedRef.current = true;
          setConnection("live");
          void refresh({ full: true });
          return;
        }
        if (
          (data.type === "message:new" || data.type === "conversation:update") &&
          data.conversationId === conversation.id
        ) {
          void refresh({ full: true });
        }
      } catch {
        // ignore malformed events
      }
    };

    source.onerror = () => {
      sseConnectedRef.current = false;
      setConnection("polling");
    };

    return () => {
      sseConnectedRef.current = false;
      source.close();
    };
  }, [conversation.id, refresh]);

  // Polling fallback + refresh when returning to the tab
  useEffect(() => {
    const interval = setInterval(() => {
      if (!sseConnectedRef.current && document.visibilityState === "visible") {
        void refresh();
      }
    }, 6000);

    const onFocus = () => void refresh({ full: true });
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh({ full: true });
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh]);

  // Mark incoming messages as read
  const hasUnreadFromOther = messages.some(
    (message) => message.from !== ownFrom && message.from !== "system" && !message.readAt,
  );

  useEffect(() => {
    if (!hasUnreadFromOther) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/conversations/${conversation.id}/read`, {
          method: "POST",
        });
        if (response.ok && !cancelled) {
          const now = new Date().toISOString();
          setMessages((previous) =>
            previous.map((message) =>
              message.from !== ownFrom && message.from !== "system" && !message.readAt
                ? { ...message, readAt: now }
                : message,
            ),
          );
        }
      } catch {
        // will retry on next refresh
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hasUnreadFromOther, conversation.id, ownFrom]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "auto") => {
    const element = listRef.current;
    if (element) element.scrollTo({ top: element.scrollHeight, behavior });
  }, []);

  useEffect(() => {
    if (stickToBottomRef.current) scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    scrollToBottom();
  }, [scrollToBottom]);

  const handleScroll = () => {
    const element = listRef.current;
    if (!element) return;
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight;
    stickToBottomRef.current = distance < 90;
  };

  const handleSent = (message: ClientMessage) => {
    stickToBottomRef.current = true;
    mergeMessages([message]);
    void refresh({ full: true });
    setTimeout(() => scrollToBottom("smooth"), 40);
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-cream/60 px-4 py-2.5 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5" data-testid="chat-connection">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              connection === "live"
                ? "bg-primary"
                : connection === "polling"
                  ? "bg-gold"
                  : "bg-muted/40",
            )}
            aria-hidden="true"
          />
          {connection === "live"
            ? "Live updates on"
            : connection === "polling"
              ? "Checking for new messages periodically"
              : "Connecting…"}
        </span>
        <div className="flex items-center gap-2">
          {refreshError ? (
            <span className="inline-flex items-center gap-1 text-danger">
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              Connection interrupted
            </span>
          ) : null}
          <StatusBadge status={status} />
        </div>
      </div>

      {isAdmin && conversation.safeguardingFlag ? (
        <div className="flex items-center gap-2 border-b border-danger/20 bg-danger-soft px-4 py-2.5 text-xs font-semibold text-danger-dark">
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          This conversation is flagged as a safeguarding concern. Follow your organisation&apos;s
          safeguarding procedure.
        </div>
      ) : null}

      <div
        ref={listRef}
        onScroll={handleScroll}
        role="log"
        aria-label="Conversation messages"
        className="flex max-h-[60vh] min-h-[320px] flex-1 flex-col gap-4 overflow-y-auto bg-cream/30 px-4 py-5 sm:max-h-[62vh] sm:px-5"
      >
        {messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <MessageCircle className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-3 font-display text-lg font-semibold text-primary-deep">
              {isAdmin ? "No messages yet" : "This is the beginning of your conversation"}
            </p>
            <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">
              {isAdmin
                ? "The visitor has not sent any messages in this conversation yet."
                : "Share as much or as little as you like. A member of our team will reply here as soon as they can."}
            </p>
          </div>
        ) : (
          messages.map((message, index) => {
            const currentDay = new Date(message.createdAt).toDateString();
            const previousDay =
              index > 0 ? new Date(messages[index - 1].createdAt).toDateString() : null;
            const showDay = currentDay !== previousDay;
            const own = message.from === ownFrom;

            return (
              <div key={message.id} className="flex flex-col gap-2">
                {showDay ? (
                  <div className="sticky top-0 z-10 flex justify-center py-0.5">
                    <span
                      suppressHydrationWarning
                      className="rounded-full border border-line bg-white px-3 py-1 text-[0.68rem] font-semibold text-muted shadow-sm"
                    >
                      {dayLabel(message.createdAt)}
                    </span>
                  </div>
                ) : null}
                <MessageBubble
                  message={message}
                  own={own}
                  senderLabel={own ? null : otherLabel}
                />
              </div>
            );
          })
        )}
      </div>

      <Composer conversationId={conversation.id} onSent={handleSent} />
    </div>
  );
}
