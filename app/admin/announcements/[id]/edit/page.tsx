import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { AnnouncementForm } from "@/components/admin/announcement-form";

export const metadata: Metadata = {
  title: "Edit announcement",
};

export default async function AdminEditAnnouncementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const announcement = await prisma.announcement.findUnique({ where: { id } });
  if (!announcement) notFound();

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
          Edit announcement
        </h1>
      </div>

      <AnnouncementForm
        announcement={{
          id: announcement.id,
          title: announcement.title,
          body: announcement.body,
          pinned: announcement.pinned,
          status: announcement.status,
        }}
      />
    </>
  );
}
