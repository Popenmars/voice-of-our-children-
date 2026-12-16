"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck, Send } from "lucide-react";
import { requestPasswordResetAction } from "@/actions/auth";
import { forgotPasswordSchema, type ForgotPasswordInput } from "@/lib/validation/auth";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/form";
import { Alert, Spinner } from "@/components/ui/feedback";

export function ForgotPasswordForm() {
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setSuccessMessage(null);
    try {
      const result = await requestPasswordResetAction(values);
      if (!result.ok) {
        setFormError(result.message);
        if (result.fieldErrors?.email) {
          setError("email", { message: result.fieldErrors.email[0] });
        }
        return;
      }
      setSuccessMessage(
        result.message ??
          "If an account exists for that email address, a password reset link is on its way.",
      );
    } catch {
      setFormError("Something went wrong while sending the reset link. Please try again.");
    }
  });

  if (successMessage && !formError) {
    return (
      <div className="space-y-5" data-testid="forgot-success">
        <Alert variant="success">{successMessage}</Alert>
        <div className="flex items-start gap-3 rounded-xl border border-line bg-cream/60 p-4 text-sm leading-relaxed text-muted">
          <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <p>
            The link expires in one hour. If you do not see the email, check your spam or junk
            folder, or try again in a few minutes.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/login" className="text-sm font-semibold text-primary hover:text-primary-dark">
            Back to sign in
          </Link>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-sm font-semibold text-muted hover:text-ink"
          >
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError ? (
        <Alert variant="error" data-testid="forgot-error">
          {formError}
        </Alert>
      ) : null}

      <div>
        <Label htmlFor="forgot-email">Email address</Label>
        <Input
          id="forgot-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          aria-invalid={errors.email ? "true" : "false"}
          {...register("email")}
        />
        <FieldError message={errors.email?.message} />
        <p className="mt-1.5 text-xs text-muted">
          Enter the email address linked to your account and we will send you a link to choose a
          new password.
        </p>
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <Spinner /> : <Send className="h-4 w-4" aria-hidden="true" />}
        {isSubmitting ? "Sending…" : "Send reset link"}
      </Button>

      <p className="text-center text-sm text-muted">
        Remembered your password?{" "}
        <Link href="/login" className="font-semibold text-primary hover:text-primary-dark">
          Sign in
        </Link>
      </p>
    </form>
  );
}
