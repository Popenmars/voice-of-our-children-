import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = {
  title: "Choose a new password",
  description: "Set a new password for your Voice of Our Children account.",
};

function firstString(value: string | string[] | undefined): string | null {
  if (typeof value === "string" && value.trim().length > 0) return value.trim();
  return null;
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = firstString(params.token);

  return (
    <>
      <div className="mb-6 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Account help</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-primary-deep sm:text-4xl">
          Choose a new password
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Pick something you have not used before. You will be signed out of other devices.
        </p>
      </div>
      <Card className="p-6 sm:p-8">
        {token ? (
          <ResetPasswordForm token={token} />
        ) : (
          <div className="space-y-5">
            <Alert variant="error">
              This reset link is missing or incomplete. Please request a new one.
            </Alert>
            <Link
              href="/forgot-password"
              className="block text-center text-sm font-semibold text-primary hover:text-primary-dark"
            >
              Request a new reset link
            </Link>
          </div>
        )}
      </Card>
    </>
  );
}
