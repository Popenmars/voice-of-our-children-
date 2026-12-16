"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Flag, MessageCircle, ShieldAlert } from "lucide-react";
import { updateConversationAction } from "@/actions/admin/conversations";
import type { ConversationUpdateInput } from "@/lib/validation/messaging";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Label, Textarea } from "@/components/ui/form";
import { Alert, Spinner } from "@/components/ui/feedback";

type Status = "OPEN" | "PENDING" | "RESOLVED";

const STATUS_OPTIONS: { value: Status; label: string; icon: typeof MessageCircle }[] = [
  { value: "OPEN", label: "Open", icon: MessageCircle },
  { value: "PENDING", label: "Pending", icon: Clock },
  { value: "RESOLVED", label: "Resolved", icon: CheckCircle2 },
];

export function ConversationControls({
  conversationId,
  initialStatus,
  initialFlag,
  initialNote,
}: {
  conversationId: string;
  initialStatus: Status;
  initialFlag: boolean;
  initialNote: string | null;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>(initialStatus);
  const [flagged, setFlagged] = useState(initialFlag);
  const [note, setNote] = useState(initialNote ?? "");
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(
    null,
  );

  const run = async (key: string, input: ConversationUpdateInput): Promise<boolean> => {
    setPendingKey(key);
    setFeedback(null);
    try {
      const result = await updateConversationAction(conversationId, input);
      if (!result.ok) {
        setFeedback({ kind: "error", text: result.message });
        return false;
      }
      setFeedback({ kind: "success", text: result.message ?? "Conversation updated." });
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
    <div className="space-y-5">
      {feedback ? <Alert variant={feedback.kind}>{feedback.text}</Alert> : null}

      <div>
        <p className="mb-2 text-sm font-semibold text-ink">Conversation status</p>
        <div className="grid grid-cols-3 gap-2">
          {STATUS_OPTIONS.map((option) => {
            const Icon = option.icon;
            const active = status === option.value;
            return (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant={active ? "primary" : "secondary"}
                disabled={busy || active}
                onClick={async () => {
                  const ok = await run(`status-${option.value}`, { status: option.value });
                  if (ok) setStatus(option.value);
                }}
                className="px-2"
              >
                {pendingKey === `status-${option.value}` ? (
                  <Spinner />
                ) : (
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {option.label}
              </Button>
            );
          })}
        </div>
      </div>

      <div
        className={cn(
          "rounded-xl border p-4",
          flagged ? "border-danger/30 bg-danger-soft/50" : "border-line bg-cream/50",
        )}
      >
        <p className="flex items-center gap-2 text-sm font-semibold text-ink">
          <ShieldAlert
            className={cn("h-4 w-4", flagged ? "text-danger" : "text-muted")}
            aria-hidden="true"
          />
          Safeguarding concern
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          {flagged
            ? "This conversation is flagged. Follow your organisation's safeguarding procedure immediately."
            : "Flag this conversation if you believe a child or young person may be at risk. Flagged conversations are highlighted across the dashboard."}
        </p>

        <div className="mt-3">
          <Label htmlFor="safeguarding-note">Internal note (not shown to the visitor)</Label>
          <Textarea
            id="safeguarding-note"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={1000}
            placeholder="What have you noticed? What action have you taken?"
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {flagged ? (
            <>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => void run("note", { safeguardingNote: note })}
              >
                {pendingKey === "note" ? <Spinner /> : null}
                Save note
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={async () => {
                  const ok = await run("clear", { safeguardingFlag: false });
                  if (ok) {
                    setFlagged(false);
                    setNote("");
                  }
                }}
              >
                {pendingKey === "clear" ? <Spinner /> : null}
                Clear flag
              </Button>
            </>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="danger"
              disabled={busy}
              onClick={async () => {
                const ok = await run("flag", {
                  safeguardingFlag: true,
                  safeguardingNote: note,
                });
                if (ok) setFlagged(true);
              }}
            >
              {pendingKey === "flag" ? <Spinner /> : <Flag className="h-3.5 w-3.5" aria-hidden="true" />}
              Flag concern
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
