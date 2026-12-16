import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, ExternalLink, Eye, Pencil, Plus } from "lucide-react";
import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { cn, formatShortDate, truncate } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { AdminPageHeader } from "@/components/admin/page-header";
import { StoryRowActions } from "@/components/admin/story-row-actions";
import { CategoryManager } from "@/components/admin/category-manager";

export const metadata: Metadata = {
  title: "Wall of Stories",
};

const PAGE_SIZE = 15;

type Props = {
  searchParams: Promise<{
    status?: string;
    category?: string;
    page?: string;
  }>;
};

export default async function AdminStoriesPage({ searchParams }: Props) {
  await requireAdmin();
  const params = await searchParams;

  const status =
    params.status === "DRAFT" || params.status === "PUBLISHED" || params.status === "ARCHIVED"
      ? params.status
      : undefined;
  const categorySlug = (params.category ?? "").trim() || undefined;
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const categories = await prisma.storyCategory.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { stories: true } } },
  });

  const activeCategory = categorySlug
    ? categories.find((category) => category.slug === categorySlug)
    : undefined;

  const where: Prisma.StoryWhereInput = {
    ...(status ? { status } : {}),
    ...(activeCategory ? { categoryId: activeCategory.id } : {}),
  };

  const total = await prisma.story.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);

  const stories = await prisma.story.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    include: {
      category: { select: { name: true, slug: true } },
      author: { select: { name: true, email: true } },
      coverImage: { select: { id: true } },
    },
  });

  const buildHref = (overrides: Record<string, string | undefined>) => {
    const merged: Record<string, string | undefined> = {
      status,
      category: activeCategory?.slug,
      page: undefined,
      ...overrides,
    };
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(merged)) {
      if (value) search.set(key, value);
    }
    const queryString = search.toString();
    return queryString ? `/admin/stories?${queryString}` : "/admin/stories";
  };

  const statusTabs: { label: string; value: string | undefined }[] = [
    { label: "All stories", value: undefined },
    { label: "Published", value: "PUBLISHED" },
    { label: "Drafts", value: "DRAFT" },
    { label: "Archived", value: "ARCHIVED" },
  ];

  return (
    <>
      <AdminPageHeader
        title="Wall of Stories"
        description="Write, review and publish stories, articles and updates for the public Wall of Stories."
        action={
          <Link href="/admin/stories/new" className={buttonStyles("primary", "md")}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New story
          </Link>
        }
      />

      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          {statusTabs.map((tab) => (
            <Link
              key={tab.label}
              href={buildHref({ status: tab.value })}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                status === tab.value
                  ? "border-primary bg-primary text-white"
                  : "border-line bg-white text-ink hover:border-primary/40",
              )}
            >
              {tab.label}
            </Link>
          ))}
          {categories.length > 0 ? (
            <>
              <span className="mx-1 hidden h-5 w-px bg-line sm:block" aria-hidden="true" />
              <Link
                href={buildHref({ category: undefined })}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  !activeCategory
                    ? "border-primary bg-primary text-white"
                    : "border-line bg-white text-ink hover:border-primary/40",
                )}
              >
                All categories
              </Link>
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={buildHref({ category: category.slug })}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    activeCategory?.id === category.id
                      ? "border-primary bg-primary text-white"
                      : "border-line bg-white text-ink hover:border-primary/40",
                  )}
                >
                  {category.name}
                </Link>
              ))}
            </>
          ) : null}
        </div>
      </Card>

      <div className="mt-5">
        {stories.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
            title="No stories here yet"
            description="Write the first story for your Wall of Stories, or clear the filters to see everything."
            action={
              <Link href="/admin/stories/new" className={buttonStyles("primary", "sm")}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                New story
              </Link>
            }
          />
        ) : (
          <ul className="space-y-4">
            {stories.map((story) => (
              <li key={story.id}>
                <Card className="p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="h-28 w-full shrink-0 overflow-hidden rounded-xl border border-line bg-primary-soft sm:h-24 sm:w-36">
                      {story.coverImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={`/api/media/${story.coverImage.id}`}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-primary/40">
                          <BookOpen className="h-7 w-7" aria-hidden="true" />
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-semibold text-primary-deep">
                          {story.title}
                        </h2>
                        <Badge
                          variant={
                            story.status === "PUBLISHED"
                              ? "purple"
                              : story.status === "ARCHIVED"
                                ? "outline"
                                : "neutral"
                          }
                        >
                          {story.status === "PUBLISHED"
                            ? "Published"
                            : story.status === "ARCHIVED"
                              ? "Archived"
                              : "Draft"}
                        </Badge>
                        {story.featured ? <Badge variant="gold">Featured</Badge> : null}
                        {story.category ? (
                          <Badge variant="outline">{story.category.name}</Badge>
                        ) : null}
                      </div>

                      <p className="mt-1.5 text-sm leading-relaxed text-muted">
                        {truncate(story.excerpt, 180)}
                      </p>
                      <p className="mt-2 text-xs text-muted">
                        {story.author.name || story.author.email} · Updated{" "}
                        {formatShortDate(story.updatedAt)}
                        {story.publishedAt
                          ? ` · Published ${formatShortDate(story.publishedAt)}`
                          : ""}
                        {" · "}/stories/{story.slug}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Link
                          href={`/admin/stories/${story.id}/edit`}
                          className={buttonStyles("primary", "sm")}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Link>
                        <Link
                          href={`/admin/stories/${story.id}/preview`}
                          className={buttonStyles("secondary", "sm")}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Preview
                        </Link>
                        {story.status === "PUBLISHED" ? (
                          <Link
                            href={`/stories/${story.slug}`}
                            target="_blank"
                            className={buttonStyles("ghost", "sm")}
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            View live
                          </Link>
                        ) : null}
                      </div>

                      <div className="mt-3 border-t border-line pt-3">
                        <StoryRowActions
                          storyId={story.id}
                          status={story.status}
                          featured={story.featured}
                          title={story.title}
                        />
                      </div>
                    </div>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <p>
          Showing {stories.length} of {total} {total === 1 ? "story" : "stories"}
        </p>
        {totalPages > 1 ? (
          <nav aria-label="Story pages" className="flex items-center gap-2">
            {page > 1 ? (
              <Link
                href={buildHref({ page: page - 1 > 1 ? String(page - 1) : undefined })}
                className={buttonStyles("secondary", "sm")}
              >
                Previous
              </Link>
            ) : null}
            <span className="px-2 text-sm font-medium">
              Page {page} of {totalPages}
            </span>
            {page < totalPages ? (
              <Link href={buildHref({ page: String(page + 1) })} className={buttonStyles("secondary", "sm")}>
                Next
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>

      <Card className="mt-8 p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-primary-deep">Story categories</h2>
        <p className="mt-1 text-sm text-muted">
          Categories help visitors browse the Wall of Stories. Deleting a category does not delete
          its stories.
        </p>
        <div className="mt-4">
          <CategoryManager
            categories={categories.map((category) => ({
              id: category.id,
              name: category.name,
              slug: category.slug,
              storyCount: category._count.stories,
            }))}
          />
        </div>
      </Card>
    </>
  );
}
