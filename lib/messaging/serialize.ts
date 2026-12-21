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

export type ClientDeliveryStatus = "pending" | "failed";

export type ClientMessage = {
  id: string;
  from: "user" | "admin" | "system";
  body: string | null;
  createdAt: string;
  readAt: string | null;
  editedAt: string | null;
  deletedAt: string | null;
  deliveryStatus?: ClientDeliveryStatus;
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
  editedAt: Date | null;
  deletedAt: Date | null;
  attachments: AttachmentRecord[];
};

export function serializeMessages(messages: MessageRecord[]): ClientMessage[] {
  return messages.map((message) => {
    const deleted = message.deletedAt !== null;
    return {
      id: message.id,
      from:
        message.senderType === "ADMIN"
          ? "admin"
          : message.senderType === "USER"
            ? "user"
            : "system",
      body: deleted ? null : message.body,
      createdAt: message.createdAt.toISOString(),
      readAt: message.readAt ? message.readAt.toISOString() : null,
      editedAt: message.editedAt && !deleted ? message.editedAt.toISOString() : null,
      deletedAt: message.deletedAt ? message.deletedAt.toISOString() : null,
      attachments: deleted
        ? []
        : message.attachments.map((attachment) => ({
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
    };
  });
}
