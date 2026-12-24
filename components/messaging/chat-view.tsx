"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, ShieldAlert, Sparkles } from "lucide-react";
import { MESSAGE_EDIT_WINDOW_MS } from "@/lib/constants";
import { cn, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { MessageBubble } from "@/components/messaging/message-bubble";
import {
  Composer,
  type ComposerSendInput,
  type ComposerSendResult,
} from "@/components/messaging/composer";
import { useChatEffects } from "@/components/messaging/use-chat-effects";
import type { ClientAttachment, ClientMessage } from "@/lib/messaging/serialize";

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

type PendingPayload = {
  body: string;
  files: File[];
  previewUrls: string[];
};

class MessageUploadError extends Error {
  retryable: boolean;

  constructor(message: string, retryable: boolean) {
    super(message);
    this.name = "MessageUploadError";
    this.retryable = retryable;
  }
}

function uploadMessage(
  conversationId: string,
  formData: FormData,
  onProgress: (percent: number) => void,
): Promise<ClientMessage> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/conversations/${conversationId}/messages`);
    xhr.responseType = "json";

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onerror = () => {
      reject(
        new MessageUploadError(
          "Network error. Your message was not sent. Tap the clock icon to retry.",
          true,
        ),
      );
    };

    xhr.ontimeout = () => {
      reject(
        new MessageUploadError(
          "The connection timed out. Your message was not sent. Tap the clock icon to retry.",
          true,
        ),
      );
    };

    xhr.onload = () => {
      const response = xhr.response as
        | { ok?: boolean; data?: { message?: ClientMessage }; message?: string }
        | null;
      if (xhr.status >= 200 && xhr.status < 300 && response?.ok && response.data?.message) {
        resolve(response.data.message);
      } else {
        const retryable = xhr.status === 0 || xhr.status >= 500;
        const fallback = retryable
          ? "Your message was not sent. Tap the clock icon to retry."
          : "Your message could not be sent. Please try again.";
        reject(new MessageUploadError(response?.message || fallback, retryable));
      }
    };

    xhr.onabort = () => {
      reject(new MessageUploadError("The upload was cancelled. Tap the clock icon to retry.", true));
    };

    xhr.send(formData);
  });
}

function createClientId(): string {
  if (typeof crypto !== "undefined") {
    if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
    if (typeof crypto.getRandomValues === "function") {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function fileKind(file: File): ClientAttachment["kind"] {
  const type = file.type.toLowerCase();
  if (type.startsWith("image/")) return "IMAGE";
  if (type.startsWith("audio/")) return "AUDIO";
  const name = file.name.toLowerCase();
  if (/\.(jpe?g|png|webp|gif)$/.test(name)) return "IMAGE";
  if (/\.(webm|ogg|oga|mp3|m4a|mp4)$/.test(name)) return "AUDIO";
  return "DOCUMENT";
}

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
  const [connection, setConnection] = useState<"connecting" | "live" | "polling">("connecting");
  const [refreshError, setRefreshError] = useState(false);
  const [effectsEnabled, setEffectsEnabled] = useChatEffects();
  const [otherTyping, setOtherTyping] = useState(false);
  const [clockNow, setClockNow] = useState(() => Date.now());

  const listRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const lastCreatedAtRef = useRef<string | null>(
    initialMessages.length > 0 ? initialMessages[initialMessages.length - 1].createdAt : null,
  );
  const sseConnectedRef = useRef(false);
  const pendingPayloadsRef = useRef<Map<string, PendingPayload>>(new Map());
  const typingClearTimerRef = useRef<number | null>(null);
  const typingStopTimerRef = useRef<number | null>(null);
  const lastTypingSentAtRef = useRef(0);
  const typingActiveRef = useRef(false);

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

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "auto") => {
    const element = listRef.current;
    if (element) element.scrollTo({ top: element.scrollHeight, behavior });
  }, []);

  const clearTypingTimer = useCallback(() => {
    if (typingClearTimerRef.current !== null) {
      window.clearTimeout(typingClearTimerRef.current);
      typingClearTimerRef.current = null;
    }
  }, []);

  const markOtherTyping = useCallback(
    (typing: boolean) => {
      clearTypingTimer();
      if (!typing) {
        setOtherTyping(false);
        return;
      }
      setOtherTyping(true);
      typingClearTimerRef.current = window.setTimeout(() => {
        typingClearTimerRef.current = null;
        setOtherTyping(false);
      }, 5000);
    },
    [clearTypingTimer],
  );

  const postTyping = useCallback(
    (typing: boolean) => {
      if (!effectsEnabled) return;
      void fetch(`/api/conversations/${conversation.id}/typing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ typing }),
        keepalive: true,
      }).catch(() => undefined);
    },
    [conversation.id, effectsEnabled],
  );

  const stopTyping = useCallback(
    (notify = true) => {
      if (typingStopTimerRef.current !== null) {
        window.clearTimeout(typingStopTimerRef.current);
        typingStopTimerRef.current = null;
      }
      lastTypingSentAtRef.current = 0;
      const wasActive = typingActiveRef.current;
      typingActiveRef.current = false;
      if (notify && wasActive) postTyping(false);
    },
    [postTyping],
  );

  const handleTypingActivity = useCallback(() => {
    if (!effectsEnabled) return;
    const now = Date.now();
    if (now - lastTypingSentAtRef.current > 2000) {
      lastTypingSentAtRef.current = now;
      typingActiveRef.current = true;
      postTyping(true);
    }
    if (typingStopTimerRef.current !== null) {
      window.clearTimeout(typingStopTimerRef.current);
    }
    typingStopTimerRef.current = window.setTimeout(() => {
      typingStopTimerRef.current = null;
      lastTypingSentAtRef.current = 0;
      if (typingActiveRef.current) {
        typingActiveRef.current = false;
        postTyping(false);
      }
    }, 3000);
  }, [effectsEnabled, postTyping]);

  const handleTypingStop = useCallback(() => stopTyping(true), [stopTyping]);

  const cleanupPayload = useCallback((tempId: string) => {
    const payload = pendingPayloadsRef.current.get(tempId);
    if (!payload) return;
    payload.previewUrls.forEach((url) => URL.revokeObjectURL(url));
    pendingPayloadsRef.current.delete(tempId);
  }, []);

  const deliverPending = useCallback(
    async (
      tempId: string,
      payload: PendingPayload,
      onProgress: (percent: number) => void,
    ): Promise<ComposerSendResult> => {
      const formData = new FormData();
      if (payload.body) formData.append("body", payload.body);
      payload.files.forEach((file) => formData.append("attachments", file, file.name));

      try {
        const message = await uploadMessage(conversation.id, formData, onProgress);
        cleanupPayload(tempId);
        setMessages((previous) => {
          const map = new Map(
            previous
              .filter((entry) => entry.id !== tempId)
              .map((entry) => [entry.id, entry]),
          );
          map.set(message.id, message);
          return [...map.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        });
        void refresh({ full: true });
        return { ok: true };
      } catch (error) {
        const uploadError =
          error instanceof MessageUploadError
            ? error
            : new MessageUploadError("Your message could not be sent. Please try again.", true);
        if (uploadError.retryable) {
          setMessages((previous) =>
            previous.map((entry) =>
              entry.id === tempId ? { ...entry, deliveryStatus: "failed" as const } : entry,
            ),
          );
          return { ok: false, error: uploadError.message, clearInput: true };
        }
        cleanupPayload(tempId);
        setMessages((previous) => previous.filter((entry) => entry.id !== tempId));
        return { ok: false, error: uploadError.message, clearInput: false };
      }
    },
    [cleanupPayload, conversation.id, refresh],
  );

  const sendOutgoing = useCallback(
    async (
      input: ComposerSendInput,
      handlers: { onProgress: (percent: number) => void },
    ): Promise<ComposerSendResult> => {
      const tempId = `pending-${createClientId()}`;
      const previewUrls = input.files.map((file) => URL.createObjectURL(file));
      const optimistic: ClientMessage = {
        id: tempId,
        from: ownFrom,
        body: input.body || null,
        createdAt: new Date().toISOString(),
        readAt: null,
        editedAt: null,
        deletedAt: null,
        supersededAt: null,
        editedVersionOfId: null,
        deliveryStatus: "pending",
        attachments: input.files.map((file, index) => ({
          id: `${tempId}-attachment-${index}`,
          name: file.name || "Attachment",
          mimeType: file.type || "application/octet-stream",
          kind: fileKind(file),
          size: file.size,
          url: previewUrls[index],
        })),
      };
      const payload: PendingPayload = {
        body: input.body,
        files: input.files,
        previewUrls,
      };
      pendingPayloadsRef.current.set(tempId, payload);
      stickToBottomRef.current = true;
      setMessages((previous) =>
        [...previous, optimistic].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      );
      setTimeout(() => scrollToBottom("smooth"), 40);
      return deliverPending(tempId, payload, handlers.onProgress);
    },
    [deliverPending, ownFrom, scrollToBottom],
  );

  const retryMessage = useCallback(
    (messageId: string) => {
      const payload = pendingPayloadsRef.current.get(messageId);
      if (!payload) return;
      stickToBottomRef.current = true;
      setMessages((previous) =>
        previous.map((entry) =>
          entry.id === messageId ? { ...entry, deliveryStatus: "pending" as const } : entry,
        ),
      );
      void deliverPending(messageId, payload, () => undefined);
    },
    [deliverPending],
  );

  const editMessage = useCallback(
    async (messageId: string, body: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const response = await fetch(
          `/api/conversations/${conversation.id}/messages/${messageId}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ body }),
          },
        );
        const payload = (await response.json().catch(() => null)) as
          | {
              ok?: boolean;
              message?: string;
              data?: {
                message?: ClientMessage;
                original?: ClientMessage | null;
                replacedMessageId?: string;
              };
            }
          | null;
        const updated = payload?.data?.message;
        if (!response.ok || !payload?.ok || !updated) {
          return {
            ok: false,
            error: payload?.message ?? "Your message could not be edited. Please try again.",
          };
        }
        const original = payload.data?.original ?? null;
        const replacedMessageId = payload.data?.replacedMessageId;
        setMessages((previous) => {
          const map = new Map(previous.map((entry) => [entry.id, entry]));
          if (replacedMessageId && replacedMessageId !== updated.id && !original) {
            map.delete(replacedMessageId);
          }
          if (original) map.set(original.id, original);
          map.set(updated.id, updated);
          return [...map.values()].sort(
            (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
          );
        });
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error. Please try again." };
      }
    },
    [conversation.id],
  );

  const deleteMessage = useCallback(
    async (messageId: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const response = await fetch(
          `/api/conversations/${conversation.id}/messages/${messageId}`,
          { method: "DELETE" },
        );
        const payload = (await response.json().catch(() => null)) as
          | {
              ok?: boolean;
              message?: string;
              data?: { message?: ClientMessage; notice?: ClientMessage };
            }
          | null;
        const updated = payload?.data?.message;
        if (!response.ok || !payload?.ok || !updated) {
          return {
            ok: false,
            error: payload?.message ?? "Your message could not be deleted. Please try again.",
          };
        }
        const notice = payload.data?.notice;
        setMessages((previous) => {
          const map = new Map(previous.map((entry) => [entry.id, entry]));
          map.set(updated.id, updated);
          if (notice) map.set(notice.id, notice);
          return [...map.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        });
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error. Please try again." };
      }
    },
    [conversation.id],
  );

  useEffect(() => {
    const interval = window.setInterval(() => setClockNow(Date.now()), 15000);
    return () => window.clearInterval(interval);
  }, []);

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
    if (typeof EventSource === "undefined") {
      const timer = window.setTimeout(() => setConnection("polling"), 0);
      return () => window.clearTimeout(timer);
    }

    const source = new EventSource("/api/messaging/stream");

    source.onopen = () => {
      sseConnectedRef.current = true;
      setConnection("live");
    };

    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as {
          type?: string;
          conversationId?: string;
          actor?: string;
          typing?: boolean;
        };
        if (data.type === "connected") {
          sseConnectedRef.current = true;
          setConnection("live");
          void refresh({ full: true });
          return;
        }
        if (data.type === "typing" && data.conversationId === conversation.id) {
          if (data.actor && data.actor !== ownFrom) {
            markOtherTyping(data.typing === true);
          }
          return;
        }
        if (
          (data.type === "message:new" || data.type === "conversation:update") &&
          data.conversationId === conversation.id
        ) {
          if (data.type === "message:new") markOtherTyping(false);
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
  }, [conversation.id, markOtherTyping, ownFrom, refresh]);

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

  // Clean up optimistic previews and typing state on unmount
  useEffect(() => {
    const pending = pendingPayloadsRef.current;
    return () => {
      for (const payload of pending.values()) {
        payload.previewUrls.forEach((url) => URL.revokeObjectURL(url));
      }
      pending.clear();
      if (typingStopTimerRef.current !== null) window.clearTimeout(typingStopTimerRef.current);
      if (typingClearTimerRef.current !== null) window.clearTimeout(typingClearTimerRef.current);
      if (typingActiveRef.current) {
        void fetch(`/api/conversations/${conversation.id}/typing`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ typing: false }),
          keepalive: true,
        }).catch(() => undefined);
      }
    };
  }, [conversation.id]);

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

  useEffect(() => {
    if (stickToBottomRef.current) scrollToBottom();
  }, [messages, otherTyping, scrollToBottom]);

  useEffect(() => {
    scrollToBottom();
  }, [scrollToBottom]);

  const handleScroll = () => {
    const element = listRef.current;
    if (!element) return;
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight;
    stickToBottomRef.current = distance < 90;
  };

  const handleToggleEffects = () => {
    const next = !effectsEnabled;
    setEffectsEnabled(next);
    if (!next) {
      markOtherTyping(false);
      stopTyping(true);
    }
  };

  return (
    <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card md:h-full">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line bg-cream/60 px-4 py-2.5 text-xs text-muted">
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
          <button
            type="button"
            role="switch"
            aria-checked={effectsEnabled}
            onClick={handleToggleEffects}
            title={effectsEnabled ? "Turn chat effects off" : "Turn chat effects on"}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold transition-colors",
              effectsEnabled
                ? "border-primary/30 bg-white text-primary hover:bg-primary-soft"
                : "border-line bg-white/60 text-muted hover:text-ink",
            )}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Effects {effectsEnabled ? "on" : "off"}
          </button>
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
        <div className="flex shrink-0 items-center gap-2 border-b border-danger/20 bg-danger-soft px-4 py-2.5 text-xs font-semibold text-danger-dark">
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
        className="flex max-h-[65vh] min-h-[320px] flex-1 flex-col gap-4 overflow-y-auto bg-cream/30 px-4 py-5 sm:px-5 md:max-h-none md:min-h-0"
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
            const canManage =
              own &&
              !message.deliveryStatus &&
              !message.deletedAt &&
              !message.supersededAt &&
              clockNow - new Date(message.createdAt).getTime() < MESSAGE_EDIT_WINDOW_MS;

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
                  effectsEnabled={effectsEnabled}
                  onRetry={retryMessage}
                  canManage={canManage}
                  onEditMessage={editMessage}
                  onDeleteMessage={deleteMessage}
                  isAdminViewer={isAdmin}
                />
              </div>
            );
          })
        )}

        {otherTyping && effectsEnabled ? (
          <div
            className="flex flex-col items-start"
            data-testid="typing-indicator"
            aria-live="polite"
          >
            <span className="mb-1 px-1 text-[0.68rem] font-bold uppercase tracking-wide text-muted">
              {otherLabel}
            </span>
            <div className="rounded-2xl rounded-bl-md border border-line bg-white px-4 py-3 shadow-sm">
              <span className="sr-only">{otherLabel} is typing…</span>
              <span className="flex items-center gap-1" aria-hidden="true">
                {[0, 1, 2].map((index) => (
                  <span
                    key={index}
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted/70"
                    style={{ animationDelay: `${index * 150}ms` }}
                  />
                ))}
              </span>
            </div>
          </div>
        ) : null}
      </div>

      <div className="shrink-0">
        <Composer
          onSend={sendOutgoing}
          onTypingActivity={handleTypingActivity}
          onTypingStop={handleTypingStop}
        />
      </div>
    </div>
  );
}
