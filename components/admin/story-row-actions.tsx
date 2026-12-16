"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Eye, EyeOff, Star, Trash2 } from "lucide-react";
import {
  archiveStoryAction,
  deleteStoryAction,
  publishStoryAction,
  toggleStoryFeaturedAction,
  unpublishStoryAction,
} from "@/actions/admin/stories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Alert, Spinner } from "@/components/ui/feedback";

export function StoryRowActions({
  storyId,
  status,
  featured,
  title,
}: {
  storyId: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  featured: boolean;
  title: string;
}) {
  const router = useRouter();
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(
    null,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmation, setConfirmation] = useState("");

  const run = async (key: string, action: () => Promise<{ ok: true; message?: string } | { ok: false; message: string }>) => {
    setPendingKey(key);
    setFeedback(null);
    try {
      const result = await action();
      if (!result.ok) {
        setFeedback({ kind: "error", text: result.message });
        return false;
      }
      setFeedback({ kind: "success", text: result.message ?? "Story updated." });
      router.refresh();
      return true;
    } catch {
      setFeedback({ kind: "error", text: "Something went wrong. Please try again." });
      return false;
    } finally {
      setPendingKey(null);
    }
  };

  const busy = pendingKey !== null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {status === "PUBLISHED" ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => void run("unpublish", () => unpublishStoryAction(storyId))}
          >
            {pendingKey === "unpublish" ? <Spinner /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
            Unpublish
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="primary"
            disabled={busy}
            onClick={() => void run("publish", () => publishStoryAction(storyId))}
          >
            {pendingKey === "publish" ? <Spinner /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
            Publish
          </Button>
        )}

        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() => void run("feature", () => toggleStoryFeaturedAction(storyId))}
        >
          {pendingKey === "feature" ? (
            <Spinner />
          ) : (
            <Star
              className={featured ? "h-3.5 w-3.5 fill-gold text-gold" : "h-3.5 w-3.5"}
              aria-hidden="true"
            />
          )}
          {featured ? "Unfeature" : "Feature"}
        </Button>

        {status !== "ARCHIVED" ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => {
              if (
                window.confirm(
                  `Archive "${title}"? It will be removed from the public website and moved out of drafts.`,
                )
              ) {
                void run("archive", () => archiveStoryAction(storyId));
              }
            }}
          >
            {pendingKey === "archive" ? <Spinner /> : <Archive className="h-3.5 w-3.5" aria-hidden="true" />}
            Archive
          </Button>
        ) : null}

        {confirmDelete ? (
          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder="Type DELETE"
              aria-label="Type DELETE to confirm story deletion"
              className="h-9 w-36"
            />
            <Button
              type="button"
              size="sm"
              variant="danger"
              disabled={busy || confirmation.trim().toUpperCase() !== "DELETE"}
              onClick={async () => {
                const ok = await run("delete", () => deleteStoryAction(storyId, confirmation));
                if (ok) setConfirmDelete(false);
              }}
            >
              {pendingKey === "delete" ? <Spinner /> : null}
              Confirm delete
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setConfirmDelete(false);
                setConfirmation("");
              }}
            >
              Cancel
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => setConfirmDelete(true)}
            className="text-danger hover:bg-danger-soft"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete
          </Button>
        )}
      </div>

      {feedback ? <Alert variant={feedback.kind}>{feedback.text}</Alert> : null}
    </div>
  );
}
