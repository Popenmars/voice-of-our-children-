/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Eye, Pencil, UserRound } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { sanitizeArticleHtml } from "@/lib/html";
import { formatDate } from "@/lib/utils";
import { Alert } from "@/components/ui/feedback";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Story preview",
};

export default async function AdminStoryPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const story = await prisma.story.findUnique({
    where: { id },
    include: {
      category: { select: { name: true } },
      author: { select: { name: true, email: true } },
      coverImage: { select: { id: true } },
      galleryImages: {
        select: { id: true, originalName: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!story) notFound();

  const content = sanitizeArticleHtml(story.content);
  const statusLabel =
    story.status === "PUBLISHED" ? "Published" : story.status === "ARCHIVED" ? "Archived" : "Draft";

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/admin/stories"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Wall of Stories
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/stories/${story.id}/edit`}
            className={buttonStyles("primary", "sm")}
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit story
          </Link>
          {story.status === "PUBLISHED" ? (
            <Link
              href={`/stories/${story.slug}`}
              target="_blank"
              className={buttonStyles("secondary", "sm")}
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              View live
            </Link>
          ) : null}
        </div>
      </div>

      {story.status !== "PUBLISHED" ? (
        <Alert variant="info" className="mb-6">
          You are previewing a {statusLabel.toLowerCase()} story. It is not visible to the public
          until it is published.
        </Alert>
      ) : null}

      <article className="overflow-hidden rounded-[1.75rem] border border-line bg-white shadow-card">
        <div className="border-b border-line bg-cream/40 px-6 py-8 sm:px-10">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={
                story.status === "PUBLISHED"
                  ? "purple"
                  : story.status === "ARCHIVED"
                    ? "outline"
                    : "neutral"
              }
            >
              {statusLabel}
            </Badge>
            {story.category ? <Badge variant="purple">{story.category.name}</Badge> : null}
            {story.featured ? <Badge variant="gold">Featured</Badge> : null}
          </div>

          <h1 className="mt-4 max-w-3xl font-display text-3xl font-semibold leading-tight text-primary-deep sm:text-4xl">
            {story.title}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
            {story.excerpt}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
            <span className="inline-flex items-center gap-2">
              <UserRound className="h-4 w-4 text-primary" aria-hidden="true" />
              {story.author.name || story.author.email}
            </span>
            {story.publishedAt ? (
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
                {formatDate(story.publishedAt)}
              </span>
            ) : (
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
                Last updated {formatDate(story.updatedAt)}
              </span>
            )}
          </div>
        </div>

        {story.coverImage ? (
          <div className="px-6 pt-6 sm:px-10">
            <div className="overflow-hidden rounded-2xl border border-line bg-primary-soft">
              <img
                src={`/api/media/${story.coverImage.id}`}
                alt={`Cover image for ${story.title}`}
                className="max-h-[460px] w-full object-cover"
              />
            </div>
          </div>
        ) : null}

        <div className="px-6 py-8 sm:px-10 sm:py-10">
          <div className="mx-auto max-w-3xl">
            <div className="prose-content" dangerouslySetInnerHTML={{ __html: content }} />

            {story.galleryImages.length > 0 ? (
              <section className="mt-10 border-t border-line pt-8" aria-label="Image gallery">
                <h2 className="font-display text-2xl font-semibold text-primary-deep">
                  Image gallery
                </h2>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {story.galleryImages.map((image) => (
                    <figure
                      key={image.id}
                      className="overflow-hidden rounded-2xl border border-line bg-cream shadow-card"
                    >
                      <img
                        src={`/api/media/${image.id}`}
                        alt={image.originalName}
                        loading="lazy"
                        className="h-56 w-full object-cover"
                      />
                    </figure>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        </div>
      </article>
    </>
  );
}
