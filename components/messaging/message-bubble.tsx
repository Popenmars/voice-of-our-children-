/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState } from "react";
import { Clock, FileText, Glasses, Mic, Pencil, Trash2, X } from "lucide-react";
import { MAX_MESSAGE_LENGTH } from "@/lib/constants";
import { cn, formatBytes, formatClock } from "@/lib/utils";
import type { ClientAttachment, ClientMessage } from "@/lib/messaging/serialize";

function AttachmentView({
  attachment,
  own,
}: {
  attachment: ClientAttachment;
  own: boolean;
}) {
  if (attachment.kind === "IMAGE") {
    return (
      <a
        href={attachment.url}
        target="_blank"
        rel="noopener noreferrer"
        className="block overflow-hidden rounded-xl"
        title={`Open ${attachment.name}`}
      >
        <img
          src={attachment.url}
          alt={attachment.name}
          loading="lazy"
          className="max-h-64 w-auto max-w-full rounded-xl object-cover"
        />
      </a>
    );
  }

  if (attachment.kind === "AUDIO") {
    return (
      <div
        className={cn(
          "rounded-xl px-2.5 py-2",
          own ? "bg-white/10" : "bg-cream",
        )}
      >
        <span
          className={cn(
            "mb-1 flex items-center gap-1.5 text-xs font-semibold",
            own ? "text-white/80" : "text-primary",
          )}
        >
          <Mic className="h-3.5 w-3.5" aria-hidden="true" />
          Voice note
        </span>
        <audio
          controls
          preload="metadata"
          src={attachment.url}
          className="h-9 w-60 max-w-full"
        >
          Your browser does not support audio playback.
        </audio>
      </div>
    );
  }

  return (
    <a
      href={attachment.url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
        own
          ? "bg-white/10 text-white hover:bg-white/20"
          : "bg-cream text-ink hover:bg-cream-dark",
      )}
    >
      <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0">
        <span className="block truncate">{attachment.name}</span>
        <span
          className={cn(
            "block text-[0.68rem] font-normal",
            own ? "text-white/65" : "text-muted",
          )}
        >
          {formatBytes(attachment.size)}
        </span>
      </span>
    </a>
  );
}

type MessageActionResult = { ok: boolean; error?: string };

export function MessageBubble({
  message,
  own,
  senderLabel,
  effectsEnabled = true,
  onRetry,
  canManage = false,
  onEditMessage,
  onDeleteMessage,
  isAdminViewer = false,
}: {
  message: ClientMessage;
  own: boolean;
  senderLabel?: string | null;
  effectsEnabled?: boolean;
  onRetry?: (messageId: string) => void;
  canManage?: boolean;
  onEditMessage?: (messageId: string, body: string) => Promise<MessageActionResult>;
  onDeleteMessage?: (messageId: string) => Promise<MessageActionResult>;
  isAdminViewer?: boolean;
}) {
  const [mode, setMode] = useState<"idle" | "editing" | "confirmDelete">("idle");
  const [draft, setDraft] = useState(message.body ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (mode !== "editing") return;
    const element = textareaRef.current;
    if (!element) return;
    element.focus();
    element.setSelectionRange(element.value.length, element.value.length);
  }, [mode]);

  if (message.from === "system") {
    return (
      <div className="mx-auto max-w-md rounded-full bg-white px-4 py-1.5 text-center text-xs text-muted ring-1 ring-line">
        {message.body}
      </div>
    );
  }

  const deleted = Boolean(message.deletedAt);
  const hideDeletedContent = deleted && !isAdminViewer;
  const showDeletedContent = deleted && isAdminViewer;
  const isOriginalVersion = Boolean(message.supersededAt);
  const isCorrection = Boolean(message.editedVersionOfId);
  const useOwnStyles = own && !(isAdminViewer && (showDeletedContent || isCorrection));
  const showVersionLabel = isAdminViewer && (isOriginalVersion || isCorrection);

  const startEditing = () => {
    setDraft(message.body ?? "");
    setError(null);
    setMode("editing");
  };

  const saveEdit = async () => {
    const trimmed = draft.trim();
    if (!trimmed && message.attachments.length === 0) {
      setError("Write a message before saving.");
      return;
    }
    if (trimmed === (message.body ?? "").trim()) {
      setMode("idle");
      setError(null);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const result = await onEditMessage?.(message.id, draft);
      if (result?.ok) {
        setMode("idle");
      } else {
        setError(result?.error ?? "Your message could not be edited. Please try again.");
      }
    } catch {
      setError("Your message could not be edited. Please try again.");
    } finally {
      setPending(false);
    }
  };

  const confirmDelete = async () => {
    setPending(true);
    setError(null);
    try {
      const result = await onDeleteMessage?.(message.id);
      if (result?.ok) {
        setMode("idle");
      } else {
        setError(result?.error ?? "Your message could not be deleted. Please try again.");
      }
    } catch {
      setError("Your message could not be deleted. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className={cn("flex flex-col", own ? "items-end" : "items-start")}>
      {!own && senderLabel ? (
        <span className="mb-1 px-1 text-[0.68rem] font-bold uppercase tracking-wide text-muted">
          {senderLabel}
        </span>
      ) : null}

      <div
        className={cn(
          "max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm sm:max-w-[78%]",
          useOwnStyles
            ? "rounded-br-md bg-primary text-white"
            : "rounded-bl-md border border-line bg-white text-ink",
          deleted && (useOwnStyles ? "bg-primary/60" : "bg-cream/70"),
          showDeletedContent && "border-danger/30 bg-danger-soft/80 text-ink",
          isAdminViewer && isCorrection && !deleted && "border-gold/50 bg-gold-soft text-ink",
        )}
      >
        {hideDeletedContent ? (
          <>
            <p className={cn("italic", own ? "text-white/80" : "text-muted")}>
              This message was deleted
            </p>
            <div
              className={cn(
                "mt-1.5 flex items-center justify-end gap-2 text-[0.68rem]",
                own ? "text-white/60" : "text-muted",
              )}
            >
              <time dateTime={message.createdAt} suppressHydrationWarning>
                {formatClock(message.createdAt)}
              </time>
            </div>
          </>
        ) : mode === "editing" ? (
          <div className="min-w-[220px] sm:min-w-[280px]">
            <textarea
              ref={textareaRef}
              value={draft}
              rows={3}
              maxLength={MAX_MESSAGE_LENGTH}
              disabled={pending}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={message.attachments.length > 0 ? "Add a caption…" : "Write a message…"}
              aria-label="Edit message"
              className="w-full resize-y rounded-xl border border-line bg-white px-3 py-2 text-sm leading-relaxed text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:opacity-60"
            />
            {message.attachments.length > 0 ? (
              <div className="mt-2 flex flex-col items-start gap-2">
                {message.attachments.map((attachment) => (
                  <AttachmentView
                    key={attachment.id}
                    attachment={attachment}
                    own={useOwnStyles}
                  />
                ))}
              </div>
            ) : null}
            {error ? (
              <p className="mt-1.5 rounded-lg bg-danger-soft px-2 py-1 text-[0.7rem] font-semibold text-danger-dark">
                {error}
              </p>
            ) : null}
            <div className="mt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setMode("idle");
                  setError(null);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-[0.68rem] font-semibold text-ink transition-colors hover:bg-cream disabled:opacity-60"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                Cancel
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => void saveEdit()}
                className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[0.68rem] font-bold text-primary transition-colors hover:bg-primary-soft disabled:opacity-60"
              >
                {pending ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        ) : (
          <>
            {showDeletedContent || showVersionLabel ? (
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                {showDeletedContent ? (
                  <span className="rounded-full bg-danger px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-white">
                    Deleted
                  </span>
                ) : null}
                {showVersionLabel ? (
                  <span className="rounded-full bg-gold px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-ink">
                    {isOriginalVersion ? "Edited · original" : "Corrected version"}
                  </span>
                ) : null}
              </div>
            ) : null}

            {showDeletedContent && !message.body && message.attachments.length === 0 ? (
              <p className="italic text-muted">This message was deleted</p>
            ) : message.body ? (
              <p className="whitespace-pre-wrap break-words">{message.body}</p>
            ) : null}

            {message.attachments.length > 0 ? (
              <div
                className={cn(
                  "flex flex-col items-start gap-2",
                  message.body ? "mt-2.5" : "",
                )}
              >
                {message.attachments.map((attachment) => (
                  <AttachmentView
                    key={attachment.id}
                    attachment={attachment}
                    own={useOwnStyles}
                  />
                ))}
              </div>
            ) : null}

            <div
              className={cn(
                "mt-1.5 flex items-center justify-end gap-2 text-[0.68rem]",
                useOwnStyles ? "text-white/70" : "text-muted",
              )}
            >
              {message.editedAt && !showVersionLabel ? (
                <span
                  className={cn("font-medium", useOwnStyles ? "text-white/75" : "text-muted")}
                  data-testid="message-edited"
                >
                  Edited
                </span>
              ) : null}
              <time dateTime={message.createdAt} suppressHydrationWarning>
                {formatClock(message.createdAt)}
              </time>
              {useOwnStyles ? (
                effectsEnabled ? (
                  message.deliveryStatus === "failed" ? (
                    <button
                      type="button"
                      onClick={() => onRetry?.(message.id)}
                      title="Not sent. Tap to retry."
                      aria-label="Message not sent. Tap to retry."
                      className="inline-flex items-center text-gold transition-opacity hover:opacity-80"
                    >
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : message.deliveryStatus === "pending" ? (
                    <span
                      className="inline-flex items-center text-white/80"
                      title="Sending…"
                      aria-label="Sending"
                    >
                      <Clock className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
                    </span>
                  ) : message.readAt ? (
                    <span
                      className="inline-flex items-center text-white/80"
                      title="Seen"
                      aria-label="Seen"
                    >
                      <Glasses className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center text-white/80"
                      title="Sent"
                      aria-label="Sent"
                    >
                      <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  )
                ) : message.deliveryStatus === "failed" ? (
                  <button
                    type="button"
                    onClick={() => onRetry?.(message.id)}
                    className="font-semibold underline underline-offset-2 hover:text-white"
                  >
                    Retry
                  </button>
                ) : null
              ) : null}
            </div>
          </>
        )}
      </div>

      {!deleted && canManage ? (
        mode === "confirmDelete" ? (
          <div className="mt-1 flex flex-wrap items-center gap-2 rounded-xl border border-danger/25 bg-danger-soft px-2.5 py-1.5 text-[0.7rem]">
            <span className="font-semibold text-danger-dark">Delete this message?</span>
            <button
              type="button"
              disabled={pending}
              onClick={() => void confirmDelete()}
              className="rounded-full bg-danger px-2.5 py-1 text-[0.68rem] font-bold text-white transition-colors hover:bg-danger-dark disabled:opacity-60"
            >
              {pending ? "Deleting…" : "Delete"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setMode("idle");
                setError(null);
              }}
              className="rounded-full border border-line bg-white px-2.5 py-1 text-[0.68rem] font-semibold text-ink transition-colors hover:bg-cream disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        ) : mode === "idle" ? (
          <div className="mt-1 flex items-center gap-1">
            <button
              type="button"
              onClick={startEditing}
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[0.68rem] font-semibold text-muted transition-colors hover:bg-white hover:text-primary"
            >
              <Pencil className="h-3 w-3" aria-hidden="true" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode("confirmDelete");
              }}
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[0.68rem] font-semibold text-muted transition-colors hover:bg-white hover:text-danger"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Delete
            </button>
          </div>
        ) : null
      ) : null}

      {!deleted && mode !== "editing" && error ? (
        <p className="mt-1 text-[0.7rem] font-semibold text-danger">{error}</p>
      ) : null}
    </div>
  );
}
