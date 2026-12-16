import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot your password?",
  description: "Request a password reset link for your Voice of Our Children account.",
};

export default function ForgotPasswordPage() {
  return (
    <>
      <div className="mb-6 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Account help</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-primary-deep sm:text-4xl">
          Forgot your password?
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          It happens. Tell us the email address you signed up with and we will send you a secure
          link to choose a new password.
        </p>
      </div>
      <Card className="p-6 sm:p-8">
        <ForgotPasswordForm />
      </Card>
    </>
  );
}
