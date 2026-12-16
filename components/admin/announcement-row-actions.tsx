"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Trash2 } from "lucide-react";
import {
  deleteAnnouncementAction,
  setAnnouncementStatusAction,
} from "@/actions/admin/announcements";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Alert, Spinner } from "@/components/ui/feedback";

export function AnnouncementRowActions({
  announcementId,
  status,
  title,
}: {
  announcementId: string;
  status: "DRAFT" | "PUBLISHED";
  title: string;
}) {
  const router = useRouter();
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(
    null,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmation, setConfirmation] = useState("");

  const run = async (
    key: string,
    action: () => Promise<{ ok: true; message?: string } | { ok: false; message: string }>,
  ) => {
    setPendingKey(key);
    setFeedback(null);
    try {
      const result = await action();
      if (!result.ok) {
        setFeedback({ kind: "error", text: result.message });
        return false;
      }
      setFeedback({ kind: "success", text: result.message ?? "Announcement updated." });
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
  const nextStatus = status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant={status === "PUBLISHED" ? "secondary" : "primary"}
          disabled={busy}
          onClick={() => void run("status", () => setAnnouncementStatusAction(announcementId, nextStatus))}
        >
          {pendingKey === "status" ? (
            <Spinner />
          ) : status === "PUBLISHED" ? (
            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {status === "PUBLISHED" ? "Unpublish" : "Publish"}
        </Button>

        {confirmDelete ? (
          <>
            <Input
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder="Type DELETE"
              aria-label="Type DELETE to confirm announcement deletion"
              className="h-9 w-36"
            />
            <Button
              type="button"
              size="sm"
              variant="danger"
              disabled={busy || confirmation.trim().toUpperCase() !== "DELETE"}
              onClick={async () => {
                const ok = await run("delete", () =>
                  deleteAnnouncementAction(announcementId, confirmation),
                );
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
          </>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => setConfirmDelete(true)}
            className="text-danger hover:bg-danger-soft"
            title={`Delete "${title}"`}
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
