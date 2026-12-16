/* eslint-disable @next/next/no-img-element */
"use client";

import { Check, CheckCheck, FileText, Mic } from "lucide-react";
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

export function MessageBubble({
  message,
  own,
  senderLabel,
}: {
  message: ClientMessage;
  own: boolean;
  senderLabel?: string | null;
}) {
  if (message.from === "system") {
    return (
      <div className="mx-auto max-w-md rounded-full bg-white px-4 py-1.5 text-center text-xs text-muted ring-1 ring-line">
        {message.body}
      </div>
    );
  }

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
          own
            ? "rounded-br-md bg-primary text-white"
            : "rounded-bl-md border border-line bg-white text-ink",
        )}
      >
        {message.body ? (
          <p className="whitespace-pre-wrap break-words">{message.body}</p>
        ) : null}

        {message.attachments.length > 0 ? (
          <div className={cn("flex flex-col items-start gap-2", message.body ? "mt-2.5" : "")}>
            {message.attachments.map((attachment) => (
              <AttachmentView key={attachment.id} attachment={attachment} own={own} />
            ))}
          </div>
        ) : null}

        <div
          className={cn(
            "mt-1.5 flex items-center justify-end gap-2 text-[0.68rem]",
            own ? "text-white/70" : "text-muted",
          )}
        >
          <time dateTime={message.createdAt} suppressHydrationWarning>
            {formatClock(message.createdAt)}
          </time>
          {own ? (
            message.readAt ? (
              <span className="inline-flex items-center gap-0.5" title="Read">
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Read
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5" title="Sent">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Sent
              </span>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}
