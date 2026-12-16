"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Send } from "lucide-react";
import { saveAnnouncementAction } from "@/actions/admin/announcements";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Textarea } from "@/components/ui/form";
import { Alert, Spinner } from "@/components/ui/feedback";

export type AnnouncementInitial = {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  status: "DRAFT" | "PUBLISHED";
};

export function AnnouncementForm({ announcement }: { announcement?: AnnouncementInitial }) {
  const router = useRouter();
  const [title, setTitle] = useState(announcement?.title ?? "");
  const [body, setBody] = useState(announcement?.body ?? "");
  const [pinned, setPinned] = useState(announcement?.pinned ?? false);

  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<"DRAFT" | "PUBLISHED" | null>(null);

  const save = async (status: "DRAFT" | "PUBLISHED") => {
    if (pending) return;
    setFormError(null);
    setSuccessMessage(null);
    setErrors({});

    const localErrors: Record<string, string[]> = {};
    if (title.trim().length < 3) localErrors.title = ["Title must be at least 3 characters."];
    if (body.trim().length < 10) localErrors.body = ["Write at least 10 characters."];
    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      setFormError("Please fix the highlighted fields and try again.");
      return;
    }

    setPending(status);
    try {
      const result = await saveAnnouncementAction({
        ...(announcement ? { id: announcement.id } : {}),
        title: title.trim(),
        body: body.trim(),
        pinned,
        status,
      });
      if (!result.ok) {
        setFormError(result.message);
        if (result.fieldErrors) setErrors(result.fieldErrors);
        return;
      }
      setSuccessMessage(result.message ?? "Announcement saved.");
      if (!announcement && result.data) {
        router.replace(`/admin/announcements/${result.data.id}/edit`);
      }
      router.refresh();
    } catch {
      setFormError("We could not save the announcement. Please try again.");
    } finally {
      setPending(null);
    }
  };

  const busy = pending !== null;
  const isPublished = announcement?.status === "PUBLISHED";

  return (
    <form
      onSubmit={(event) => event.preventDefault()}
      noValidate
      className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]"
    >
      <div className="min-w-0 space-y-5">
        {formError ? <Alert variant="error">{formError}</Alert> : null}
        {successMessage ? <Alert variant="success">{successMessage}</Alert> : null}

        <Card className="p-5 sm:p-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="announcement-title">Title</Label>
              <Input
                id="announcement-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. New opening hours for our listening service"
                maxLength={160}
                aria-invalid={errors.title ? "true" : "false"}
              />
              <FieldError message={errors.title?.[0]} />
            </div>

            <div>
              <Label htmlFor="announcement-body">Message</Label>
              <Textarea
                id="announcement-body"
                rows={10}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="Write the announcement here. Line breaks are kept as you type them."
                maxLength={5000}
                aria-invalid={errors.body ? "true" : "false"}
              />
              <FieldError message={errors.body?.[0]} />
              <p className="mt-1.5 text-xs text-muted">{body.length}/5000 characters</p>
            </div>
          </div>
        </Card>
      </div>

      <aside className="space-y-5">
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-primary-deep">
              {announcement ? "Update announcement" : "Publish announcement"}
            </h2>
            {announcement ? (
              <Badge variant={isPublished ? "purple" : "neutral"}>
                {isPublished ? "Published" : "Draft"}
              </Badge>
            ) : (
              <Badge variant="neutral">New</Badge>
            )}
          </div>

          <label className="mt-4 flex items-start gap-2.5 rounded-xl border border-line bg-cream/50 p-3 text-sm leading-relaxed text-ink">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(event) => setPinned(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-line accent-primary"
            />
            <span>
              <span className="font-semibold">Pin this announcement</span>
              <span className="mt-0.5 block text-xs text-muted">
                Pinned announcements appear before all others on the home page.
              </span>
            </span>
          </label>

          <div className="mt-4 flex flex-col gap-2">
            <Button
              type="button"
              size="md"
              disabled={busy}
              onClick={() => void save("PUBLISHED")}
              data-testid="announcement-publish"
            >
              {pending === "PUBLISHED" ? <Spinner /> : <Send className="h-4 w-4" aria-hidden="true" />}
              {pending === "PUBLISHED"
                ? "Saving…"
                : isPublished
                  ? "Update published announcement"
                  : "Save & publish"}
            </Button>
            <Button
              type="button"
              size="md"
              variant="secondary"
              disabled={busy}
              onClick={() => void save("DRAFT")}
              data-testid="announcement-draft"
            >
              {pending === "DRAFT" ? <Spinner /> : <Save className="h-4 w-4" aria-hidden="true" />}
              {pending === "DRAFT"
                ? "Saving…"
                : isPublished
                  ? "Unpublish & save as draft"
                  : "Save draft"}
            </Button>
          </div>
        </Card>

        <div className="rounded-2xl border border-gold/40 bg-gold-soft/70 p-5 text-sm leading-relaxed text-muted">
          <p className="font-semibold text-primary-deep">Where announcements appear</p>
          <p className="mt-1.5">
            Published announcements are shown on the home page. Keep them short, clear and
            child-friendly. Drafts stay private to administrators.
          </p>
        </div>
      </aside>
    </form>
  );
}
