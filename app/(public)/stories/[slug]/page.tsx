/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, UserRound } from "lucide-react";
import { prisma } from "@/lib/db";
import { sanitizeArticleHtml } from "@/lib/html";
import { Badge } from "@/components/ui/badge";
import { StoryCard, type StoryCardData } from "@/components/stories/story-card";
import { formatDate } from "@/lib/utils";

type StoryPageProps = {
  params: Promise<{ slug: string }>;
};

async function getPublishedStory(slug: string) {
  return prisma.story.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      author: { select: { name: true } },
      coverImage: { select: { id: true } },
      galleryImages: { select: { id: true, originalName: true }, orderBy: { createdAt: "asc" } },
    },
  });
}

export async function generateMetadata({ params }: StoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const story = await getPublishedStory(slug);
  if (!story) return { title: "Story not found" };

  return {
    title: story.title,
    description: story.excerpt,
    openGraph: {
      title: story.title,
      description: story.excerpt,
      type: "article",
      publishedTime: story.publishedAt?.toISOString(),
    },
  };
}

export default async function StoryDetailPage({ params }: StoryPageProps) {
  const { slug } = await params;
  const story = await getPublishedStory(slug);
  if (!story) notFound();

  const relatedStories = await prisma.story.findMany({
    where: {
      status: "PUBLISHED",
      id: { not: story.id },
      ...(story.categoryId ? { categoryId: story.categoryId } : {}),
    },
    orderBy: { publishedAt: "desc" },
    take: 3,
    include: {
      category: { select: { name: true, slug: true } },
      coverImage: { select: { id: true } },
    },
  });

  const authorName = story.author.name || "Our team";

  return (
    <article>
      <div className="border-b border-line bg-white">
        <div className="container-page py-8 sm:py-10">
          <Link
            href="/stories"
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Wall of Stories
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            {story.category ? (
              <Link href={`/stories?category=${story.category.slug}`}>
                <Badge variant="purple">{story.category.name}</Badge>
              </Link>
            ) : null}
            {story.featured ? <Badge variant="gold">Featured</Badge> : null}
          </div>

          <h1 className="mt-4 max-w-4xl font-display text-3xl font-semibold leading-tight text-primary-deep sm:text-5xl">
            {story.title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted sm:text-lg">
            {story.excerpt}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
            <span className="inline-flex items-center gap-2">
              <UserRound className="h-4 w-4 text-primary" aria-hidden="true" />
              {authorName}
            </span>
            {story.publishedAt ? (
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
                <time dateTime={story.publishedAt.toISOString()}>
                  {formatDate(story.publishedAt)}
                </time>
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {story.coverImage ? (
        <div className="container-page -mb-2 mt-8">
          <div className="overflow-hidden rounded-[1.75rem] border border-line bg-primary-soft shadow-card">
            <img
              src={`/api/media/${story.coverImage.id}`}
              alt={`Cover image for ${story.title}`}
              className="max-h-[540px] w-full object-cover"
            />
          </div>
        </div>
      ) : null}

      <div className="container-page py-10 sm:py-14">
        <div className="mx-auto max-w-3xl">
          <div
            className="prose-content"
            dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(story.content) }}
          />

          {story.galleryImages.length > 0 ? (
            <section className="mt-12 border-t border-line pt-8" aria-label="Image gallery">
              <h2 className="font-display text-2xl font-semibold text-primary-deep">
                More from this story
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {story.galleryImages.map((image) => (
                  <figure
                    key={image.id}
                    className="overflow-hidden rounded-2xl border border-line bg-white shadow-card"
                  >
                    <img
                      src={`/api/media/${image.id}`}
                      alt={image.originalName}
                      loading="lazy"
                      className="h-64 w-full object-cover"
                    />
                  </figure>
                ))}
              </div>
            </section>
          ) : null}

          <div className="mt-12 rounded-2xl border border-line bg-white p-6 shadow-card">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-xl font-semibold text-primary-deep">
                  Would you like to talk to someone?
                </h2>
                <p className="mt-1 text-sm text-muted">
                  You can start a private conversation with our team at any time.
                </p>
              </div>
              <Link
                href="/talk"
                className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
              >
                Talk to us
              </Link>
            </div>
          </div>
        </div>
      </div>

      {relatedStories.length > 0 ? (
        <section className="border-t border-line bg-white">
          <div className="container-page py-12 sm:py-14">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
                  Keep reading
                </p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-primary-deep sm:text-3xl">
                  More from the Wall of Stories
                </h2>
              </div>
              <Link href="/stories" className="text-sm font-semibold text-primary hover:text-primary-dark">
                View all stories
              </Link>
            </div>
            <div className="mt-7 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {relatedStories.map((related) => (
                <StoryCard key={related.id} story={related as StoryCardData} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </article>
  );
}
