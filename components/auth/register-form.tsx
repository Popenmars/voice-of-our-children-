"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { registerAction } from "@/actions/auth";
import { registerSchema, type RegisterInput } from "@/lib/validation/auth";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError, FieldHint } from "@/components/ui/form";
import { PasswordInput } from "@/components/ui/password-input";
import { Alert, Spinner } from "@/components/ui/feedback";

export function RegisterForm() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptedTerms: false,
      ageConfirmed: false,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await registerAction(values);
      if (!result.ok) {
        setFormError(result.message);
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            if (
              field === "name" ||
              field === "email" ||
              field === "password" ||
              field === "confirmPassword" ||
              field === "acceptedTerms" ||
              field === "ageConfirmed"
            ) {
              setError(field, { message: messages[0] });
            }
          }
        }
        return;
      }
      router.replace(result.data?.redirectTo ?? "/messages");
      router.refresh();
    } catch {
      setFormError("Something went wrong while creating your account. Please try again.");
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError ? (
        <Alert variant="error" data-testid="register-error">
          {formError}
        </Alert>
      ) : null}

      <div>
        <Label htmlFor="register-name">Name</Label>
        <Input
          id="register-name"
          autoComplete="name"
          placeholder="How we should address you"
          aria-invalid={errors.name ? "true" : "false"}
          {...register("name")}
        />
        <FieldError message={errors.name?.message} />
      </div>

      <div>
        <Label htmlFor="register-email">Email address</Label>
        <Input
          id="register-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          aria-invalid={errors.email ? "true" : "false"}
          {...register("email")}
        />
        <FieldError message={errors.email?.message} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="register-password">Password</Label>
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            aria-invalid={errors.password ? "true" : "false"}
            {...register("password")}
          />
          <FieldError message={errors.password?.message} />
          <FieldHint>Use at least 8 characters, including a letter and a number.</FieldHint>
        </div>
        <div>
          <Label htmlFor="register-confirm">Confirm password</Label>
          <PasswordInput
            id="register-confirm"
            autoComplete="new-password"
            placeholder="Repeat your password"
            aria-invalid={errors.confirmPassword ? "true" : "false"}
            {...register("confirmPassword")}
          />
          <FieldError message={errors.confirmPassword?.message} />
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-line bg-cream/60 p-4">
        <label className="flex items-start gap-2.5 text-sm leading-relaxed text-ink">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-line accent-primary"
            aria-invalid={errors.acceptedTerms ? "true" : "false"}
            {...register("acceptedTerms")}
          />
          <span>
            I have read and accept the{" "}
            <Link href="/terms" target="_blank" className="font-semibold text-primary underline">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" target="_blank" className="font-semibold text-primary underline">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        <FieldError message={errors.acceptedTerms?.message} />

        <label className="flex items-start gap-2.5 text-sm leading-relaxed text-ink">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-line accent-primary"
            aria-invalid={errors.ageConfirmed ? "true" : "false"}
            {...register("ageConfirmed")}
          />
          <span>
            I confirm that I am old enough to use this service under the rules that apply to me,
            or that I have permission from a parent or guardian to use it.
          </span>
        </label>
        <FieldError message={errors.ageConfirmed?.message} />
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={isSubmitting}
        data-testid="register-submit"
      >
        {isSubmitting ? <Spinner /> : <UserPlus className="h-4 w-4" aria-hidden="true" />}
        {isSubmitting ? "Creating your account…" : "Create my account"}
      </Button>

      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary hover:text-primary-dark">
          Sign in
        </Link>
      </p>
    </form>
  );
}
