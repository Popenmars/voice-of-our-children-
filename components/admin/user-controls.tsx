"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, UserCheck, UserX } from "lucide-react";
import { deleteUserAction, setUserSuspendedAction } from "@/actions/admin/users";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form";
import { Alert, Spinner } from "@/components/ui/feedback";

export function UserControls({
  userId,
  status,
  displayName,
}: {
  userId: string;
  status: "ACTIVE" | "SUSPENDED" | "DELETED";
  displayName: string;
}) {
  const router = useRouter();
  const [confirmation, setConfirmation] = useState("");
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(
    null,
  );

  const setSuspended = async (suspend: boolean) => {
    setPendingKey(suspend ? "suspend" : "reactivate");
    setFeedback(null);
    try {
      const result = await setUserSuspendedAction(userId, suspend);
      if (!result.ok) {
        setFeedback({ kind: "error", text: result.message });
        return;
      }
      setFeedback({ kind: "success", text: result.message ?? "Account updated." });
      router.refresh();
    } catch {
      setFeedback({ kind: "error", text: "Something went wrong. Please try again." });
    } finally {
      setPendingKey(null);
    }
  };

  const remove = async () => {
    setPendingKey("delete");
    setFeedback(null);
    try {
      const result = await deleteUserAction(userId, confirmation);
      if (!result.ok) {
        setFeedback({ kind: "error", text: result.message });
        return;
      }
      router.push("/admin/users");
      router.refresh();
    } catch {
      setFeedback({ kind: "error", text: "Something went wrong. Please try again." });
      setPendingKey(null);
    }
  };

  const busy = pendingKey !== null;

  if (status === "DELETED") {
    return (
      <Alert variant="info">
        This account has been deleted and anonymised. Conversation history is retained for
        safeguarding records.
      </Alert>
    );
  }

  return (
    <div className="space-y-5">
      {feedback ? <Alert variant={feedback.kind}>{feedback.text}</Alert> : null}

      <div>
        <p className="text-sm font-semibold text-ink">Account access</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          {status === "ACTIVE"
            ? `Suspending ${displayName} signs them out immediately and prevents them from signing in again until reactivated.`
            : `${displayName} is suspended. Reactivating restores access straight away.`}
        </p>
        <div className="mt-3">
          {status === "ACTIVE" ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={() => void setSuspended(true)}
            >
              {pendingKey === "suspend" ? (
                <Spinner />
              ) : (
                <UserX className="h-4 w-4" aria-hidden="true" />
              )}
              Suspend account
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={busy}
              onClick={() => void setSuspended(false)}
            >
              {pendingKey === "reactivate" ? (
                <Spinner />
              ) : (
                <UserCheck className="h-4 w-4" aria-hidden="true" />
              )}
              Reactivate account
            </Button>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-danger/25 bg-danger-soft/50 p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-danger-dark">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          Delete account
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          This permanently removes the person&apos;s name, email and password and signs them out.
          Their conversations stay available to administrators for safeguarding records. This
          cannot be undone.
        </p>
        <div className="mt-3">
          <Label htmlFor="delete-user-confirmation" className="text-xs">
            Type DELETE to confirm
          </Label>
          <Input
            id="delete-user-confirmation"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            placeholder="DELETE"
            autoComplete="off"
            className="h-10"
          />
        </div>
        <Button
          type="button"
          variant="danger"
          size="sm"
          className="mt-3"
          disabled={busy || confirmation.trim().toUpperCase() !== "DELETE"}
          onClick={() => void remove()}
        >
          {pendingKey === "delete" ? <Spinner /> : null}
          Delete account permanently
        </Button>
      </div>
    </div>
  );
}
