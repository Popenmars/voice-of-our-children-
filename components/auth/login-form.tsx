"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn } from "lucide-react";
import { loginAction } from "@/actions/auth";
import { loginSchema, type LoginInput } from "@/lib/validation/auth";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/form";
import { PasswordInput } from "@/components/ui/password-input";
import { Alert, Spinner } from "@/components/ui/feedback";

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", next: next ?? "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await loginAction(values);
      if (!result.ok) {
        setFormError(result.message);
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            if (field === "email" || field === "password" || field === "next") {
              setError(field, { message: messages[0] });
            }
          }
        }
        return;
      }
      router.replace(result.data?.redirectTo ?? "/messages");
      router.refresh();
    } catch {
      setFormError("Something went wrong while signing you in. Please try again.");
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError ? (
        <Alert variant="error" data-testid="login-error">
          {formError}
        </Alert>
      ) : null}

      <input type="hidden" {...register("next")} />

      <div>
        <Label htmlFor="login-email">Email address</Label>
        <Input
          id="login-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          aria-invalid={errors.email ? "true" : "false"}
          {...register("email")}
        />
        <FieldError message={errors.email?.message} />
      </div>

      <div>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="login-password">Password</Label>
          <Link
            href="/forgot-password"
            className="mb-1.5 text-xs font-semibold text-primary hover:text-primary-dark"
          >
            Forgot your password?
          </Link>
        </div>
        <PasswordInput
          id="login-password"
          autoComplete="current-password"
          placeholder="Enter your password"
          aria-invalid={errors.password ? "true" : "false"}
          {...register("password")}
        />
        <FieldError message={errors.password?.message} />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting} data-testid="login-submit">
        {isSubmitting ? <Spinner /> : <LogIn className="h-4 w-4" aria-hidden="true" />}
        {isSubmitting ? "Signing in…" : "Sign in"}
      </Button>

      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link href="/register" className="font-semibold text-primary hover:text-primary-dark">
          Create an account
        </Link>{" "}
        or{" "}
        <Link href="/talk" className="font-semibold text-primary hover:text-primary-dark">
          talk to us anonymously
        </Link>
        .
      </p>
    </form>
  );
}
