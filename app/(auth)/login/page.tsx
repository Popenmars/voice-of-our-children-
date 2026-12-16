import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession, isAdminRole } from "@/lib/auth/session";
import { safeRedirectPath } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Voice of Our Children account to view your conversations and support.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getSession();
  if (session) redirect(isAdminRole(session.role) ? "/admin" : "/messages");

  const params = await searchParams;
  const next = typeof params.next === "string" ? safeRedirectPath(params.next, "") : "";

  return (
    <>
      <div className="mb-6 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Welcome back</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-primary-deep sm:text-4xl">
          Sign in to your account
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Pick up your private conversations and see replies from our team.
        </p>
      </div>
      <Card className="p-6 sm:p-8">
        <LoginForm next={next} />
      </Card>
    </>
  );
}
