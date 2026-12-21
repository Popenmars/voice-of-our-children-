export const APP_NAME = "Voice of Our Children";

export const BRAND = {
  purple: "#5D288A",
  red: "#C22636",
  cream: "#F5F2E9",
  gold: "#D4A137",
  ink: "#29242E",
  muted: "#77717E",
  line: "#E8E3DC",
  white: "#FFFFFF",
} as const;

export const DEFAULT_CONTACT_EMAIL = "voiceofourchildren6@gmail.com";
export const DEFAULT_WHATSAPP_URL = "https://wa.me/message/3VSXIQ4NQO5WK1";
export const DEFAULT_INSTAGRAM_URL =
  "https://www.instagram.com/theirvoices0?hvrq=d2NiZ3V2cGk5N3k3";
export const DEFAULT_TIKTOK_URL = "https://www.tiktok.com/@theirvoices0?_r=1&_t=ZS-9CG1gCMENUa";

export const MAX_MESSAGE_LENGTH = 4000;
export const MESSAGE_EDIT_WINDOW_MS = 5 * 60 * 1000;
export const MAX_ATTACHMENTS_PER_MESSAGE = 3;
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_EDITOR_IMAGE_BYTES = 8 * 1024 * 1024;

export const CONVERSATION_STATUS_LABELS: Record<string, string> = {
  OPEN: "Open",
  PENDING: "Pending",
  RESOLVED: "Resolved",
};

export const STORY_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

export const ENQUIRY_STATUS_LABELS: Record<string, string> = {
  NEW: "New",
  READ: "Read",
  ARCHIVED: "Archived",
};

export type AttachmentKindValue = "IMAGE" | "AUDIO" | "DOCUMENT";

export const ALLOWED_UPLOADS: Record<
  string,
  { kind: AttachmentKindValue; extensions: string[]; label: string }
> = {
  "image/jpeg": { kind: "IMAGE", extensions: [".jpg", ".jpeg"], label: "JPEG image" },
  "image/png": { kind: "IMAGE", extensions: [".png"], label: "PNG image" },
  "image/webp": { kind: "IMAGE", extensions: [".webp"], label: "WebP image" },
  "image/gif": { kind: "IMAGE", extensions: [".gif"], label: "GIF image" },
  "audio/webm": { kind: "AUDIO", extensions: [".webm"], label: "WebM audio" },
  "audio/ogg": { kind: "AUDIO", extensions: [".ogg", ".oga"], label: "Ogg audio" },
  "audio/mpeg": { kind: "AUDIO", extensions: [".mp3"], label: "MP3 audio" },
  "audio/mp4": { kind: "AUDIO", extensions: [".m4a", ".mp4"], label: "M4A audio" },
  "application/pdf": { kind: "DOCUMENT", extensions: [".pdf"], label: "PDF document" },
  "text/plain": { kind: "DOCUMENT", extensions: [".txt"], label: "Text document" },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": {
    kind: "DOCUMENT",
    extensions: [".docx"],
    label: "Word document",
  },
};

export const ATTACHMENT_ACCEPT =
  ".jpg,.jpeg,.png,.webp,.gif,.pdf,.txt,.docx,image/jpeg,image/png,image/webp,image/gif,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export const VOICE_NOTE_MAX_SECONDS = 300;

export const STORIES_PAGE_SIZE = 9;
