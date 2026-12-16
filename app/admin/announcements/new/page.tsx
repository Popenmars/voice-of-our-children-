import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { AnnouncementForm } from "@/components/admin/announcement-form";

export const metadata: Metadata = {
  title: "New announcement",
};

export default async function AdminNewAnnouncementPage() {
  await requireAdmin();

  return (
    <>
      <div className="mb-6">
        <Link
          href="/admin/announcements"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to announcements
        </Link>
        <h1 className="mt-3 font-display text-2xl font-semibold text-primary-deep sm:text-3xl">
          New announcement
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
          Write a clear update for the home page. You can save it as a draft and publish when you
          are ready.
        </p>
      </div>

      <AnnouncementForm />
    </>
  );
}
