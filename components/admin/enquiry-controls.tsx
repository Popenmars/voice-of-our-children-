"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Mail, MailOpen } from "lucide-react";
import { updateEnquiryStatusAction } from "@/actions/admin/conversations";
import { Button } from "@/components/ui/button";
import { Alert, Spinner } from "@/components/ui/feedback";

type EnquiryStatus = "NEW" | "READ" | "ARCHIVED";

export function EnquiryControls({
  enquiryId,
  status,
}: {
  enquiryId: string;
  status: EnquiryStatus;
}) {
  const router = useRouter();
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(
    null,
  );

  const update = async (key: string, next: EnquiryStatus) => {
    setPendingKey(key);
    setFeedback(null);
    try {
      const result = await updateEnquiryStatusAction(enquiryId, next);
      if (!result.ok) {
        setFeedback({ kind: "error", text: result.message });
        return;
      }
      setFeedback({ kind: "success", text: result.message ?? "Enquiry updated." });
      router.refresh();
    } catch {
      setFeedback({ kind: "error", text: "Something went wrong. Please try again." });
    } finally {
      setPendingKey(null);
    }
  };

  const busy = pendingKey !== null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {status === "NEW" ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => void update("read", "READ")}
          >
            {pendingKey === "read" ? <Spinner /> : <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />}
            Mark as read
          </Button>
        ) : null}
        {status === "READ" ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => void update("unread", "NEW")}
          >
            {pendingKey === "unread" ? <Spinner /> : <Mail className="h-3.5 w-3.5" aria-hidden="true" />}
            Mark as unread
          </Button>
        ) : null}
        {status === "ARCHIVED" ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => void update("restore", "READ")}
          >
            {pendingKey === "restore" ? <Spinner /> : <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />}
            Restore to read
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => void update("archive", "ARCHIVED")}
          >
            {pendingKey === "archive" ? <Spinner /> : <Archive className="h-3.5 w-3.5" aria-hidden="true" />}
            Archive
          </Button>
        )}
      </div>
      {feedback ? <Alert variant={feedback.kind}>{feedback.text}</Alert> : null}
    </div>
  );
}
