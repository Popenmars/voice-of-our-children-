import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Star } from "lucide-react";
import { prisma } from "@/lib/db";
import { STORIES_PAGE_SIZE } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { StoryCard, type StoryCardData } from "@/components/stories/story-card";
import { EmptyState } from "@/components/ui/feedback";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Wall of Stories",
  description:
    "Read approved stories, testimonials, announcements, educational articles and updates from our organisation.",
};

type StoriesPageProps = {
  searchParams: Promise<{ category?: string; page?: string }>;
};

export default async function StoriesPage({ searchParams }: StoriesPageProps) {
  const params = await searchParams;
  const activeCategorySlug = params.category?.trim() || null;
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const [categories, activeCategory] = await Promise.all([
    prisma.storyCategory.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { stories: { where: { status: "PUBLISHED" } } } },
      },
    }),
    activeCategorySlug
      ? prisma.storyCategory.findUnique({
          where: { slug: activeCategorySlug },
          select: { id: true, name: true, slug: true },
        })
      : Promise.resolve(null),
  ]);

  const where = {
    status: "PUBLISHED" as const,
    ...(activeCategory ? { categoryId: activeCategory.id } : {}),
  };

  const total = await prisma.story.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / STORIES_PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const [stories, featuredStory] = await Promise.all([
    prisma.story.findMany({
      where,
      orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
      skip: (page - 1) * STORIES_PAGE_SIZE,
      take: STORIES_PAGE_SIZE,
      include: {
        category: { select: { name: true, slug: true } },
        coverImage: { select: { id: true } },
      },
    }),
    page === 1
      ? prisma.story.findFirst({
          where: { ...where, featured: true },
          orderBy: { publishedAt: "desc" },
          include: {
            category: { select: { name: true, slug: true } },
            coverImage: { select: { id: true } },
          },
        })
      : Promise.resolve(null),
  ]);

  const categoriesWithStories = categories.filter((category) => category._count.stories > 0);
  const gridStories = featuredStory
    ? stories.filter((story) => story.id !== featuredStory.id)
    : stories;

  const buildPageHref = (targetPage: number) => {
    const query = new URLSearchParams();
    if (activeCategory?.slug) query.set("category", activeCategory.slug);
    if (targetPage > 1) query.set("page", String(targetPage));
    const queryString = query.toString();
    return queryString ? `/stories?${queryString}` : "/stories";
  };

  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="container-page py-12 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
            Wall of Stories
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold leading-tight text-primary-deep sm:text-5xl">
            Stories that inform, encourage and connect our community
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
            Browse testimonials, success stories, educational articles and updates — every story
            here is reviewed and published by our team.
          </p>

          {categoriesWithStories.length > 0 ? (
            <div className="mt-7 flex flex-wrap gap-2" aria-label="Filter stories by category">
              <Link
                href="/stories"
                className={cn(
                  "rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                  !activeCategory
                    ? "border-primary bg-primary text-white"
                    : "border-line bg-white text-ink hover:border-primary/40",
                )}
              >
                All stories ({categories.reduce((sum, category) => sum + category._count.stories, 0)})
              </Link>
              {categoriesWithStories.map((category) => (
                <Link
                  key={category.id}
                  href={`/stories?category=${category.slug}`}
                  className={cn(
                    "rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                    activeCategory?.id === category.id
                      ? "border-primary bg-primary text-white"
                      : "border-line bg-white text-ink hover:border-primary/40",
                  )}
                >
                  {category.name} ({category._count.stories})
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section className="container-page py-12 sm:py-14">
        {stories.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
            title={activeCategory ? "No stories in this category yet" : "Stories are on their way"}
            description={
              activeCategory
                ? "Try another category or browse all published stories."
                : "Our team is preparing stories, updates and announcements. Please check back soon."
            }
            action={
              activeCategory ? (
                <Link href="/stories" className={buttonStyles("secondary", "sm")}>
                  View all stories
                </Link>
              ) : (
                <Link href="/talk" className={buttonStyles("primary", "sm")}>
                  Talk to us
                </Link>
              )
            }
          />
        ) : (
          <>
            {featuredStory ? (
              <article className="mb-10 grid overflow-hidden rounded-[1.75rem] border border-gold/40 bg-white shadow-card lg:grid-cols-[1.1fr_0.9fr]">
                <Link
                  href={`/stories/${featuredStory.slug}`}
                  className="relative block min-h-64 bg-primary-soft lg:min-h-full"
                  aria-label={featuredStory.title}
                >
                  {featuredStory.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/media/${featuredStory.coverImage.id}`}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full min-h-64 w-full items-center justify-center bg-primary-soft">
                      <Star className="h-10 w-10 text-primary/50" aria-hidden="true" />
                    </span>
                  )}
                  <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1 text-xs font-bold uppercase tracking-wide text-ink shadow-sm">
                    <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    Featured story
                  </span>
                </Link>

                <div className="flex flex-col justify-center p-6 sm:p-9">
                  {featuredStory.category ? (
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                      {featuredStory.category.name}
                    </p>
                  ) : null}
                  <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-primary-deep">
                    <Link href={`/stories/${featuredStory.slug}`} className="hover:text-primary">
                      {featuredStory.title}
                    </Link>
                  </h2>
                  <p className="mt-3 text-base leading-relaxed text-muted">
                    {featuredStory.excerpt}
                  </p>
                  <div className="mt-6">
                    <Link href={`/stories/${featuredStory.slug}`} className={buttonStyles("primary", "md")}>
                      Read the full story
                    </Link>
                  </div>
                </div>
              </article>
            ) : null}

            {gridStories.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {gridStories.map((story) => (
                  <StoryCard key={story.id} story={story as StoryCardData} />
                ))}
              </div>
            ) : null}

            {totalPages > 1 ? (
              <nav
                aria-label="Story pages"
                className="mt-10 flex items-center justify-center gap-2"
              >
                {page > 1 ? (
                  <Link href={buildPageHref(page - 1)} className={buttonStyles("secondary", "sm")}>
                    Previous
                  </Link>
                ) : null}
                <span className="px-3 text-sm font-medium text-muted">
                  Page {page} of {totalPages}
                </span>
                {page < totalPages ? (
                  <Link href={buildPageHref(page + 1)} className={buttonStyles("secondary", "sm")}>
                    Next
                  </Link>
                ) : null}
              </nav>
            ) : null}
          </>
        )}
      </section>
    </>
  );
}
