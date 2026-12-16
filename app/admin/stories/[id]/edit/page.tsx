import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Eye } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { buttonStyles } from "@/components/ui/button";
import { StoryEditor } from "@/components/admin/story-editor";

export const metadata: Metadata = {
  title: "Edit story",
};

export default async function AdminEditStoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const [story, categories] = await Promise.all([
    prisma.story.findUnique({
      where: { id },
      include: {
        coverImage: { select: { id: true } },
        galleryImages: {
          select: { id: true, originalName: true },
          orderBy: { createdAt: "asc" },
        },
      },
    }),
    prisma.storyCategory.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!story) notFound();

  return (
    <>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/admin/stories"
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Wall of Stories
          </Link>
          <h1 className="mt-3 font-display text-2xl font-semibold text-primary-deep sm:text-3xl">
            Edit story
          </h1>
          <p className="mt-1 text-sm text-muted">
            /stories/{story.slug}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/stories/${story.id}/preview`}
            className={buttonStyles("secondary", "sm")}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            Preview
          </Link>
          {story.status === "PUBLISHED" ? (
            <Link
              href={`/stories/${story.slug}`}
              target="_blank"
              className={buttonStyles("ghost", "sm")}
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              View live
            </Link>
          ) : null}
        </div>
      </div>

      <StoryEditor
        categories={categories}
        story={{
          id: story.id,
          title: story.title,
          slug: story.slug,
          excerpt: story.excerpt,
          content: story.content,
          categoryId: story.categoryId,
          featured: story.featured,
          status: story.status,
          coverImageId: story.coverImage?.id ?? null,
          galleryImages: story.galleryImages,
        }}
      />
    </>
  );
}
