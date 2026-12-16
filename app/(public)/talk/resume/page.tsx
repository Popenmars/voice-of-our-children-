import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, KeyRound } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ResumeForm } from "@/components/messaging/resume-form";

export const metadata: Metadata = {
  title: "Resume a private conversation",
  description: "Use your private access code to return to your anonymous conversation.",
};

export default function ResumeConversationPage() {
  return (
    <section className="container-page py-12 sm:py-16">
      <div className="mx-auto max-w-lg">
        <Link
          href="/talk"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Talk to us
        </Link>

        <div className="mt-6 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-soft text-gold">
            <KeyRound className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-3xl font-semibold text-primary-deep sm:text-4xl">
            Resume your conversation
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Enter the private access code you saved when you started your anonymous conversation.
          </p>
        </div>

        <Card className="mt-7 p-6 sm:p-8">
          <ResumeForm />
        </Card>

        <p className="mt-5 text-center text-xs leading-relaxed text-muted">
          Lost your access code? For your safety we cannot recover it or look up your conversation
          by name or email. You are welcome to start a new private conversation at any time.
        </p>
      </div>
    </section>
  );
}
