"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { updateProfileAction } from "@/actions/auth";
import { updateProfileSchema, type UpdateProfileInput } from "@/lib/validation/auth";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/form";
import { Alert, Spinner } from "@/components/ui/feedback";

export function ProfileForm({ defaultName }: { defaultName: string }) {
  const router = useRouter();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { name: defaultName },
  });

  const onSubmit = handleSubmit(async (values) => {
    setSuccessMessage(null);
    setFormError(null);
    try {
      const result = await updateProfileAction(values);
      if (!result.ok) {
        setFormError(result.message);
        if (result.fieldErrors?.name) {
          setError("name", { message: result.fieldErrors.name[0] });
        }
        return;
      }
      setSuccessMessage(result.message ?? "Your profile has been updated.");
      router.refresh();
    } catch {
      setFormError("Something went wrong while saving your profile. Please try again.");
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {successMessage ? <Alert variant="success">{successMessage}</Alert> : null}
      {formError ? <Alert variant="error">{formError}</Alert> : null}

      <div>
        <Label htmlFor="profile-name">Display name</Label>
        <Input
          id="profile-name"
          autoComplete="name"
          placeholder="How we should address you"
          aria-invalid={errors.name ? "true" : "false"}
          {...register("name")}
        />
        <FieldError message={errors.name?.message} />
        <p className="mt-1.5 text-xs text-muted">
          Our team sees this name when you message us from your account.
        </p>
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? <Spinner /> : <Save className="h-4 w-4" aria-hidden="true" />}
        {isSubmitting ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}
