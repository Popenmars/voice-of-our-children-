"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound } from "lucide-react";
import { changePasswordAction } from "@/actions/auth";
import { changePasswordSchema, type ChangePasswordInput } from "@/lib/validation/auth";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError, FieldHint } from "@/components/ui/form";
import { Alert, Spinner } from "@/components/ui/feedback";

export function ChangePasswordForm() {
  const router = useRouter();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setSuccessMessage(null);
    setFormError(null);
    try {
      const result = await changePasswordAction(values);
      if (!result.ok) {
        setFormError(result.message);
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            if (
              field === "currentPassword" ||
              field === "newPassword" ||
              field === "confirmPassword"
            ) {
              setError(field, { message: messages[0] });
            }
          }
        }
        return;
      }
      reset({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setSuccessMessage(
        result.message ?? "Your password has been changed. Other devices have been signed out.",
      );
      router.refresh();
    } catch {
      setFormError("Something went wrong while changing your password. Please try again.");
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {successMessage ? <Alert variant="success">{successMessage}</Alert> : null}
      {formError ? <Alert variant="error">{formError}</Alert> : null}

      <div>
        <Label htmlFor="current-password">Current password</Label>
        <Input
          id="current-password"
          type="password"
          autoComplete="current-password"
          aria-invalid={errors.currentPassword ? "true" : "false"}
          {...register("currentPassword")}
        />
        <FieldError message={errors.currentPassword?.message} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            aria-invalid={errors.newPassword ? "true" : "false"}
            {...register("newPassword")}
          />
          <FieldError message={errors.newPassword?.message} />
          <FieldHint>At least 8 characters, with a letter and a number.</FieldHint>
        </div>
        <div>
          <Label htmlFor="confirm-new-password">Confirm new password</Label>
          <Input
            id="confirm-new-password"
            type="password"
            autoComplete="new-password"
            aria-invalid={errors.confirmPassword ? "true" : "false"}
            {...register("confirmPassword")}
          />
          <FieldError message={errors.confirmPassword?.message} />
        </div>
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? <Spinner /> : <KeyRound className="h-4 w-4" aria-hidden="true" />}
        {isSubmitting ? "Updating password…" : "Change password"}
      </Button>
    </form>
  );
}
