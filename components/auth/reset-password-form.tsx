"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound } from "lucide-react";
import { resetPasswordAction } from "@/actions/auth";
import { resetPasswordSchema, type ResetPasswordInput } from "@/lib/validation/auth";
import { Button, buttonStyles } from "@/components/ui/button";
import { Label, FieldError, FieldHint } from "@/components/ui/form";
import { PasswordInput } from "@/components/ui/password-input";
import { Alert, Spinner } from "@/components/ui/feedback";

export function ResetPasswordForm({ token }: { token: string }) {
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, password: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await resetPasswordAction(values);
      if (!result.ok) {
        setFormError(result.message);
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            if (field === "password" || field === "confirmPassword" || field === "token") {
              setError(field, { message: messages[0] });
            }
          }
        }
        return;
      }
      setSuccessMessage(
        result.message ?? "Your password has been updated. You can now sign in.",
      );
    } catch {
      setFormError("Something went wrong while updating your password. Please try again.");
    }
  });

  if (successMessage && !formError) {
    return (
      <div className="space-y-5" data-testid="reset-success">
        <Alert variant="success">{successMessage}</Alert>
        <Link href="/login" className={buttonStyles("primary", "lg", "w-full")}>
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError ? (
        <Alert variant="error" data-testid="reset-error">
          {formError}
        </Alert>
      ) : null}

      <input type="hidden" {...register("token")} />

      <div>
        <Label htmlFor="reset-password">New password</Label>
        <PasswordInput
          id="reset-password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          aria-invalid={errors.password ? "true" : "false"}
          {...register("password")}
        />
        <FieldError message={errors.password?.message} />
        <FieldHint>Use at least 8 characters, including a letter and a number.</FieldHint>
      </div>

      <div>
        <Label htmlFor="reset-confirm">Confirm new password</Label>
        <PasswordInput
          id="reset-confirm"
          autoComplete="new-password"
          placeholder="Repeat your new password"
          aria-invalid={errors.confirmPassword ? "true" : "false"}
          {...register("confirmPassword")}
        />
        <FieldError message={errors.confirmPassword?.message} />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <Spinner /> : <KeyRound className="h-4 w-4" aria-hidden="true" />}
        {isSubmitting ? "Updating password…" : "Set new password"}
      </Button>

      <p className="text-center text-sm text-muted">
        <Link href="/forgot-password" className="font-semibold text-primary hover:text-primary-dark">
          Request a new reset link
        </Link>
      </p>
    </form>
  );
}
