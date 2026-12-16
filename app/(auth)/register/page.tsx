import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { Card } from "@/components/ui/card";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create an account",
  description:
    "Create a free account to manage your conversations with our team in one private place.",
};

export default async function RegisterPage() {
  const session = await getSession();
  if (session) redirect("/messages");

  return (
    <>
      <div className="mb-6 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Join us</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-primary-deep sm:text-4xl">
          Create your account
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          An account lets you start and return to conversations, and keep everything in one safe
          place. You can still choose to talk to us anonymously at any time.
        </p>
      </div>
      <Card className="p-6 sm:p-8">
        <RegisterForm />
      </Card>
    </>
  );
}
