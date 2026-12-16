"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  File as FileIcon,
  Mic,
  Paperclip,
  Send,
  Square,
  Trash2,
  X,
} from "lucide-react";
import {
  ATTACHMENT_ACCEPT,
  MAX_ATTACHMENTS_PER_MESSAGE,
  MAX_ATTACHMENT_BYTES,
  MAX_MESSAGE_LENGTH,
  VOICE_NOTE_MAX_SECONDS,
} from "@/lib/constants";
import { cn, formatBytes } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/feedback";
import type { ClientMessage } from "@/lib/messaging/serialize";

type AttachmentDraft = {
  id: string;
  file: File;
  previewUrl: string | null;
};

const ALLOWED_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".pdf",
  ".txt",
  ".docx",
];

function isAllowedFile(file: File): boolean {
  const type = file.type.toLowerCase();
  if (
    type.startsWith("image/") ||
    type.startsWith("audio/") ||
    type === "application/pdf" ||
    type === "text/plain" ||
    type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return true;
  }
  const lower = file.name.toLowerCase();
  return ALLOWED_EXTENSIONS.some((extension) => lower.endsWith(extension));
}

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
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
      reject(new Error("Network error. Please check your connection and try again."));
    };

    xhr.onload = () => {
      const response = xhr.response as
        | { ok?: boolean; data?: { message?: ClientMessage }; message?: string }
        | null;
      if (xhr.status >= 200 && xhr.status < 300 && response?.ok && response.data?.message) {
        resolve(response.data.message);
      } else {
        reject(new Error(response?.message || "Your message could not be sent. Please try again."));
      }
    };

    xhr.send(formData);
  });
}

export function Composer({
  conversationId,
  onSent,
}: {
  conversationId: string;
  onSent: (message: ClientMessage) => void;
}) {
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<AttachmentDraft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState(0);

  const [voiceState, setVoiceState] = useState<"idle" | "recording" | "review">("idle");
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [voicePreviewUrl, setVoicePreviewUrl] = useState<string | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const cancelledRef = useRef(false);

  const cleanupStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    recorderRef.current = null;
  }, []);

  const clearVoice = useCallback(() => {
    setVoiceFile(null);
    setVoicePreviewUrl((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return null;
    });
    setVoiceState("idle");
    setRecordingSeconds(0);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (voiceState !== "recording") return;
    const timer = setInterval(() => {
      setRecordingSeconds((seconds) => seconds + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [voiceState]);

  const stopRecording = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    } else {
      cleanupStream();
      setVoiceState("idle");
    }
  }, [cleanupStream]);

  useEffect(() => {
    if (voiceState === "recording" && recordingSeconds >= VOICE_NOTE_MAX_SECONDS) {
      stopRecording();
    }
  }, [voiceState, recordingSeconds, stopRecording]);

  const startRecording = async () => {
    setError(null);
    if (voiceState !== "idle") return;
    if (attachments.length >= MAX_ATTACHMENTS_PER_MESSAGE) {
      setError("Remove an attachment before recording a voice note.");
      return;
    }
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError("Voice recording is not supported in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const candidates = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
        "audio/mp4",
      ];
      const supported = candidates.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = supported
        ? new MediaRecorder(stream, { mimeType: supported })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      cancelledRef.current = false;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        const rawType = (recorder.mimeType || supported || "audio/webm").split(";")[0];
        const blob = new Blob(chunksRef.current, { type: rawType });
        const extension =
          rawType === "audio/mp4"
            ? "m4a"
            : rawType === "audio/ogg"
              ? "ogg"
              : rawType === "audio/mpeg"
                ? "mp3"
                : "webm";
        cleanupStream();

        if (cancelledRef.current) {
          setVoiceState("idle");
          setRecordingSeconds(0);
          return;
        }

        if (blob.size === 0) {
          setVoiceState("idle");
          setRecordingSeconds(0);
          setError("The recording was empty. Please try again.");
          return;
        }

        const file = new File([blob], `voice-note.${extension}`, { type: rawType });
        setRecordingSeconds(0);
        setVoiceFile(file);
        setVoicePreviewUrl(URL.createObjectURL(blob));
        setVoiceState("review");
      };

      recorder.start();
      setRecordingSeconds(0);
      setVoiceState("recording");
    } catch (caught) {
      cleanupStream();
      const name = (caught as { name?: string }).name;
      if (name === "NotAllowedError" || name === "SecurityError") {
        setError(
          "Microphone permission was denied. Allow microphone access in your browser to record a voice note.",
        );
      } else if (name === "NotFoundError") {
        setError("No microphone was found on this device.");
      } else {
        setError("The microphone could not be started. Please try again.");
      }
    }
  };

  const cancelRecording = () => {
    cancelledRef.current = true;
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    } else {
      cleanupStream();
      setVoiceState("idle");
      setRecordingSeconds(0);
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments((previous) => {
      const target = previous.find((item) => item.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return previous.filter((item) => item.id !== id);
    });
  };

  const clearAttachments = () => {
    setAttachments((previous) => {
      previous.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
      return [];
    });
  };

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);

    const remaining = MAX_ATTACHMENTS_PER_MESSAGE - attachments.length;
    if (remaining <= 0) {
      setError(`You can attach up to ${MAX_ATTACHMENTS_PER_MESSAGE} files per message.`);
      return;
    }

    const accepted: AttachmentDraft[] = [];
    const errors: string[] = [];

    for (const file of Array.from(fileList)) {
      if (accepted.length >= remaining) {
        errors.push(`Only ${MAX_ATTACHMENTS_PER_MESSAGE} attachments are allowed per message.`);
        break;
      }
      if (file.size === 0) {
        errors.push(`"${file.name}" is empty and was skipped.`);
        continue;
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        errors.push(
          `"${file.name}" is too large (${formatBytes(file.size)}). Maximum size is ${formatBytes(MAX_ATTACHMENT_BYTES)}.`,
        );
        continue;
      }
      if (!isAllowedFile(file)) {
        errors.push(`"${file.name}" is not a supported file type.`);
        continue;
      }
      accepted.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
      });
    }

    if (accepted.length > 0) {
      setAttachments((previous) => [...previous, ...accepted]);
    }
    if (errors.length > 0) setError(errors[0]);
  };

  const send = async (options: { voice?: File | null } = {}) => {
    const body = text.trim();
    const voice = options.voice ?? null;
    const files = [...attachments.map((item) => item.file), ...(voice ? [voice] : [])];

    if (!body && files.length === 0) {
      setError("Write a message or attach something first.");
      return;
    }
    if (files.length > MAX_ATTACHMENTS_PER_MESSAGE) {
      setError(`You can send up to ${MAX_ATTACHMENTS_PER_MESSAGE} attachments per message.`);
      return;
    }

    setSending(true);
    setError(null);
    setProgress(0);

    const formData = new FormData();
    if (body) formData.append("body", body);
    files.forEach((file) => formData.append("attachments", file, file.name));

    try {
      const message = await uploadMessage(conversationId, formData, setProgress);
      onSent(message);
      setText("");
      clearAttachments();
      if (voice) clearVoice();
      if (textareaRef.current) textareaRef.current.style.height = "auto";
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Your message could not be sent.");
    } finally {
      setSending(false);
      setProgress(0);
    }
  };

  const canSendText = !sending && !text.trim() && attachments.length === 0;

  return (
    <div className="border-t border-line bg-white p-3 sm:p-4">
      {error ? (
        <div
          role="alert"
          className="mb-3 flex items-start justify-between gap-3 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-sm text-danger-dark"
        >
          <span>{error}</span>
          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setError(null)}
            className="mt-0.5 shrink-0 rounded-full p-0.5 hover:bg-danger/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {sending ? (
        <div className="mb-3">
          <div className="mb-1 flex items-center justify-between text-xs font-medium text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Spinner className="h-3.5 w-3.5" />
              Sending…
            </span>
            <span>{progress}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-cream-dark">
            <div
              className="h-full rounded-full bg-primary transition-all duration-150"
              style={{ width: `${Math.max(progress, 5)}%` }}
            />
          </div>
        </div>
      ) : null}

      {attachments.length > 0 ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {attachments.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-2 rounded-xl border border-line bg-cream/70 py-1.5 pl-1.5 pr-2.5"
            >
              {item.previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.previewUrl}
                  alt=""
                  className="h-10 w-10 rounded-lg object-cover"
                />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-primary">
                  <FileIcon className="h-4 w-4" aria-hidden="true" />
                </span>
              )}
              <span className="min-w-0">
                <span className="block max-w-36 truncate text-xs font-semibold text-ink">
                  {item.file.name}
                </span>
                <span className="block text-[0.65rem] text-muted">
                  {formatBytes(item.file.size)}
                </span>
              </span>
              <button
                type="button"
                aria-label={`Remove ${item.file.name}`}
                onClick={() => removeAttachment(item.id)}
                disabled={sending}
                className="rounded-full p-1 text-muted hover:bg-black/5 hover:text-danger"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {voiceState === "recording" ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-3">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-60" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-danger" />
            </span>
            <div>
              <p className="text-sm font-semibold text-danger-dark">Recording voice note</p>
              <p className="text-xs text-danger-dark/80" aria-live="polite">
                {formatDuration(recordingSeconds)} / {formatDuration(VOICE_NOTE_MAX_SECONDS)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={cancelRecording}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={stopRecording}>
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Stop
            </Button>
          </div>
        </div>
      ) : null}

      {voiceState === "review" && voicePreviewUrl && voiceFile ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary-soft/60 px-3.5 py-3">
          <div className="min-w-0 flex-1">
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-primary-deep">
              <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              Voice note ready · {formatBytes(voiceFile.size)}
            </p>
            <audio controls src={voicePreviewUrl} className="h-9 w-full max-w-xs" />
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={clearVoice}
              disabled={sending}
              aria-label="Discard voice note"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Discard
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={sending}
              onClick={() => void send({ voice: voiceFile })}
              data-testid="send-voice-note"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Send voice note
            </Button>
          </div>
        </div>
      ) : null}

      <div className="flex items-end gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept={ATTACHMENT_ACCEPT}
          multiple
          className="sr-only"
          aria-label="Attach files"
          onChange={(event) => {
            handleFiles(event.target.files);
            event.target.value = "";
          }}
        />

        <button
          type="button"
          aria-label="Attach files"
          title="Attach images or documents"
          disabled={sending || voiceState === "recording"}
          onClick={() => fileInputRef.current?.click()}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-white text-primary transition-colors hover:border-primary/40 hover:bg-primary-soft disabled:opacity-50"
        >
          <Paperclip className="h-5 w-5" aria-hidden="true" />
        </button>

        {voiceState === "idle" ? (
          <button
            type="button"
            aria-label="Record a voice note"
            title="Record a voice note"
            disabled={sending}
            onClick={() => void startRecording()}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-white text-primary transition-colors hover:border-primary/40 hover:bg-primary-soft disabled:opacity-50"
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : null}

        <label htmlFor="chat-message-input" className="sr-only">
          Write a message
        </label>
        <textarea
          id="chat-message-input"
          ref={textareaRef}
          value={text}
          rows={1}
          maxLength={MAX_MESSAGE_LENGTH}
          disabled={sending || voiceState === "recording"}
          placeholder={
            voiceState === "recording" ? "Recording in progress…" : "Write what's on your mind…"
          }
          onChange={(event) => {
            setText(event.target.value);
            const element = event.target;
            element.style.height = "auto";
            element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              if (!canSendText) void send();
            }
          }}
          className="max-h-40 min-h-11 flex-1 resize-none rounded-2xl border border-line bg-cream/40 px-4 py-2.5 text-sm leading-relaxed text-ink placeholder:text-muted/70 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:opacity-60"
        />

        <button
          type="button"
          aria-label="Send message"
          data-testid="send-message"
          disabled={canSendText || sending || voiceState === "recording"}
          onClick={() => void send()}
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-sm transition-colors hover:bg-primary-dark disabled:bg-primary/35",
          )}
        >
          {sending ? (
            <Spinner />
          ) : (
            <Send className="h-4.5 w-4.5" aria-hidden="true" />
          )}
        </button>
      </div>

      <p className="mt-2 px-1 text-[0.68rem] text-muted">
        {text.length > MAX_MESSAGE_LENGTH - 500
          ? `${text.length}/${MAX_MESSAGE_LENGTH} characters · `
          : ""}
        Press Enter to send, Shift + Enter for a new line. Images, voice notes, PDF, DOCX and TXT up
        to 10 MB.
      </p>
    </div>
  );
}
