import type { Metadata } from "next";
import Link from "next/link";
import { Megaphone, Pencil, Plus } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatShortDate, truncate } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { AdminPageHeader } from "@/components/admin/page-header";
import { AnnouncementRowActions } from "@/components/admin/announcement-row-actions";

export const metadata: Metadata = {
  title: "Announcements",
};

export default async function AdminAnnouncementsPage() {
  await requireAdmin();

  const announcements = await prisma.announcement.findMany({
    orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
    include: { author: { select: { name: true, email: true } } },
  });

  return (
    <>
      <AdminPageHeader
        title="Announcements"
        description="Short updates shown on the home page. Publish or unpublish at any time — unpublished announcements stay here as drafts."
        action={
          <Link href="/admin/announcements/new" className={buttonStyles("primary", "md")}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New announcement
          </Link>
        }
      />

      {announcements.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="h-5 w-5" aria-hidden="true" />}
          title="No announcements yet"
          description="Share news, service updates or encouraging messages with your community."
          action={
            <Link href="/admin/announcements/new" className={buttonStyles("primary", "sm")}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New announcement
            </Link>
          }
        />
      ) : (
        <ul className="space-y-4">
          {announcements.map((announcement) => (
            <li key={announcement.id}>
              <Card className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-semibold text-primary-deep">
                        {announcement.title}
                      </h2>
                      <Badge variant={announcement.status === "PUBLISHED" ? "purple" : "neutral"}>
                        {announcement.status === "PUBLISHED" ? "Published" : "Draft"}
                      </Badge>
                      {announcement.pinned ? <Badge variant="gold">Pinned</Badge> : null}
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">
                      {truncate(announcement.body, 320)}
                    </p>
                    <p className="mt-2 text-xs text-muted">
                      {announcement.author.name || announcement.author.email} · Updated{" "}
                      {formatShortDate(announcement.updatedAt)}
                      {announcement.publishedAt
                        ? ` · Published ${formatShortDate(announcement.publishedAt)}`
                        : ""}
                    </p>
                  </div>
                  <Link
                    href={`/admin/announcements/${announcement.id}/edit`}
                    className={buttonStyles("secondary", "sm")}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Link>
                </div>

                <div className="mt-4 border-t border-line pt-3">
                  <AnnouncementRowActions
                    announcementId={announcement.id}
                    status={announcement.status}
                    title={announcement.title}
                  />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
