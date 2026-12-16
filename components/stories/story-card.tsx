/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ArrowRight, CalendarDays, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export type StoryCardData = {
  slug: string;
  title: string;
  excerpt: string;
  featured?: boolean;
  publishedAt: Date | string | null;
  coverImage?: { id: string } | null;
  category?: { name: string; slug: string } | null;
};

export function StoryCard({
  story,
  className = "",
}: {
  story: StoryCardData;
  className?: string;
}) {
  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft ${className}`}
    >
      <Link
        href={`/stories/${story.slug}`}
        className="relative block aspect-[16/10] overflow-hidden bg-primary-soft"
        aria-label={story.title}
        tabIndex={-1}
      >
        {story.coverImage ? (
          <img
            src={`/api/media/${story.coverImage.id}`}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center bg-primary-soft">
            <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white/70 text-primary">
              <Star className="h-7 w-7" aria-hidden="true" />
            </span>
          </span>
        )}
        {story.featured ? (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wide text-ink shadow-sm">
            <Star className="h-3 w-3 fill-current" aria-hidden="true" />
            Featured
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          {story.category ? <Badge variant="purple">{story.category.name}</Badge> : null}
          {story.publishedAt ? (
            <span className="inline-flex items-center gap-1 text-xs text-muted">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {formatDate(story.publishedAt)}
            </span>
          ) : null}
        </div>

        <h3 className="mt-3 font-display text-xl font-semibold leading-snug text-primary-deep">
          <Link href={`/stories/${story.slug}`} className="hover:text-primary">
            {story.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted">
          {story.excerpt}
        </p>

        <Link
          href={`/stories/${story.slug}`}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary-dark"
        >
          Read story
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
