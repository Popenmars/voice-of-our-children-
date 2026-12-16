import "server-only";
import { signAttachmentUrl } from "@/lib/storage";

export type ClientAttachment = {
  id: string;
  name: string;
  mimeType: string;
  kind: "IMAGE" | "AUDIO" | "DOCUMENT";
  size: number;
  url: string;
};

export type ClientMessage = {
  id: string;
  from: "user" | "admin" | "system";
  body: string | null;
  createdAt: string;
  readAt: string | null;
  attachments: ClientAttachment[];
};

type AttachmentRecord = {
  id: string;
  originalName: string;
  mimeType: string;
  kind: string;
  size: number;
  visibility: string;
};

export type MessageRecord = {
  id: string;
  senderType: string;
  body: string | null;
  createdAt: Date;
  readAt: Date | null;
  attachments: AttachmentRecord[];
};

export function serializeMessages(messages: MessageRecord[]): ClientMessage[] {
  return messages.map((message) => ({
    id: message.id,
    from:
      message.senderType === "ADMIN"
        ? "admin"
        : message.senderType === "USER"
          ? "user"
          : "system",
    body: message.body,
    createdAt: message.createdAt.toISOString(),
    readAt: message.readAt ? message.readAt.toISOString() : null,
    attachments: message.attachments.map((attachment) => ({
      id: attachment.id,
      name: attachment.originalName,
      mimeType: attachment.mimeType,
      kind:
        attachment.kind === "IMAGE" || attachment.kind === "AUDIO"
          ? attachment.kind
          : "DOCUMENT",
      size: attachment.size,
      url:
        attachment.visibility === "PUBLIC"
          ? `/api/media/${attachment.id}`
          : signAttachmentUrl(attachment.id),
    })),
  }));
}
