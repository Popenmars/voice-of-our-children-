"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/form";
import { Alert, Spinner } from "@/components/ui/feedback";

export function ResumeForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const trimmed = code.trim();
    if (!/^[A-Za-z0-9_-]{43}$/.test(trimmed)) {
      setError("Enter the full 43-character access code exactly as you saved it.");
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/anonymous/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; message?: string; data?: { conversationId?: string } }
        | null;

      if (!response.ok || !payload?.ok || !payload.data?.conversationId) {
        setError(payload?.message ?? "We could not find a conversation for that access code.");
        setPending(false);
        return;
      }

      router.push(`/talk/${payload.data.conversationId}`);
      router.refresh();
    } catch {
      setError("We could not reach the server. Check your connection and try again.");
      setPending(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {error ? (
        <Alert variant="error" data-testid="resume-error">
          {error}
        </Alert>
      ) : null}

      <div>
        <Label htmlFor="resume-code">Access code</Label>
        <Input
          id="resume-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Paste your private access code"
          className="font-mono"
          aria-invalid={error ? "true" : "false"}
        />
        <FieldError message={error ?? undefined} />
        <p className="mt-1.5 text-xs text-muted">
          Your access code is the long code shown when you started your anonymous conversation. It
          is not your email address.
        </p>
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <Spinner /> : <KeyRound className="h-4 w-4" aria-hidden="true" />}
        {pending ? "Finding your conversation…" : "Resume conversation"}
      </Button>
    </form>
  );
}
