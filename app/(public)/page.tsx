import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Heart,
  Lock,
  Megaphone,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { getOrganisationProfile } from "@/lib/settings";
import { buttonStyles } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { StoryCard, type StoryCardData } from "@/components/stories/story-card";
import { ContactChannels } from "@/components/brand/contact-channels";
import { formatDate } from "@/lib/utils";

export default async function HomePage() {
  const [profile, featured, latest, publishedCount, announcements] = await Promise.all([
    getOrganisationProfile(),
    prisma.story.findMany({
      where: { status: "PUBLISHED", featured: true },
      orderBy: { publishedAt: "desc" },
      take: 3,
      include: {
        category: { select: { name: true, slug: true } },
        coverImage: { select: { id: true } },
      },
    }),
    prisma.story.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      take: 3,
      include: {
        category: { select: { name: true, slug: true } },
        coverImage: { select: { id: true } },
      },
    }),
    prisma.story.count({ where: { status: "PUBLISHED" } }),
    prisma.announcement.findMany({
      where: { status: "PUBLISHED" },
      orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
      take: 3,
    }),
  ]);

  const storiesToShow: StoryCardData[] = (featured.length > 0 ? featured : latest) as StoryCardData[];
  const showingFeatured = featured.length > 0;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-primary-soft blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 bottom-0 h-72 w-72 rounded-full bg-gold-soft blur-3xl"
        />

        <div className="container-page relative grid items-center gap-12 pb-16 pt-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14 lg:pb-24 lg:pt-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-primary-deep shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              {profile.tagline}
            </span>

            <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-primary-deep sm:text-5xl lg:text-[3.6rem]">
              {profile.heroHeadline}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              {profile.heroSubheadline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/talk" className={buttonStyles("primary", "lg")}>
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                Start a conversation
              </Link>
              <Link href="/login" className={buttonStyles("secondary", "lg")}>
                <UserRound className="h-4 w-4" aria-hidden="true" />
                Sign in to your account
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
              <span className="inline-flex items-center gap-2">
                <Lock className="h-4 w-4 text-primary" aria-hidden="true" />
                No account needed to start
              </span>
              <span className="inline-flex items-center gap-2">
                <Heart className="h-4 w-4 text-danger" aria-hidden="true" />
                You choose what you share
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-gold" aria-hidden="true" />
                Replies from our team
              </span>
            </div>
          </div>

          {/* Decorative conversation illustration */}
          <div className="relative" aria-hidden="true">
            <div className="relative rounded-[2rem] border border-line bg-white p-5 shadow-soft sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white">
                    <MessageCircle className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-primary-deep">A safe conversation</p>
                    <p className="text-xs text-muted">Private &amp; supportive</p>
                  </div>
                </div>
                <Badge variant="gold">
                  <Lock className="h-3 w-3" /> Anonymous
                </Badge>
              </div>

              <div className="mt-6 space-y-3.5">
                <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-cream px-4 py-3 text-sm leading-relaxed text-ink">
                  I&apos;ve been feeling overwhelmed lately and I didn&apos;t know who to talk to.
                </div>
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-md bg-primary px-4 py-3 text-sm leading-relaxed text-white">
                  Thank you for reaching out. You&apos;re not alone — we&apos;re here to listen.
                </div>
                <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-cream px-4 py-3 text-sm leading-relaxed text-ink">
                  Could we talk about what happens next?
                </div>
                <div className="ml-auto flex w-fit items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1.5 text-xs font-medium text-primary">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                  Typing a reply…
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2 rounded-2xl border border-line bg-cream/60 px-4 py-3">
                <span className="flex-1 text-sm text-muted">Write what&apos;s on your mind…</span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-3 hidden rotate-[-3deg] items-center gap-2.5 rounded-2xl border border-gold/30 bg-gold-soft px-4 py-3 shadow-card sm:flex">
              <Star className="h-5 w-5 fill-gold text-gold" />
              <div>
                <p className="text-xs font-bold text-ink">You matter.</p>
                <p className="text-[0.7rem] text-muted">Your voice is worth hearing.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-line bg-white">
        <div className="container-page py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">How it works</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-primary-deep sm:text-4xl">
              Reaching out is simpler than you might think
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              Whether you want to stay anonymous or keep a personal account, the first step is
              always the same — say hello.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              {
                number: "01",
                title: "Share what's on your mind",
                description:
                  "Start a private conversation without giving your name. You can write, send a voice note or attach a file.",
                Icon: MessageCircle,
              },
              {
                number: "02",
                title: "Our team listens and replies",
                description:
                  "A member of our team reads your message and responds with care, guidance and clear next steps.",
                Icon: Heart,
              },
              {
                number: "03",
                title: "Stay supported, your way",
                description:
                  "Keep the conversation going with a private access code, or create an account to manage everything in one place.",
                Icon: ShieldCheck,
              },
            ].map(({ number, title, description, Icon }) => (
              <div
                key={number}
                className="relative rounded-2xl border border-line bg-cream/60 p-6 transition-colors hover:border-primary/25"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-display text-3xl font-semibold text-gold/70">{number}</span>
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold text-primary-deep">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About + services */}
      <section>
        <div className="container-page grid gap-10 py-16 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Who we are</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-primary-deep sm:text-4xl">
              A welcoming place where every child is heard
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted">{profile.aboutIntro}</p>
            <Link
              href="/about"
              className={buttonStyles("secondary", "md", "mt-6")}
            >
              Learn more about us
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {(profile.services.length > 0
              ? profile.services
              : [
                  {
                    title: "A listening ear",
                    description:
                      "A confidential space to share what is on your mind, at your own pace.",
                  },
                  {
                    title: "Practical guidance",
                    description:
                      "Support with school, family and personal challenges, with clear next steps.",
                  },
                ]
            ).map((service) => (
              <div
                key={service.title}
                className="rounded-2xl border border-line bg-white p-5 shadow-card"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-soft text-gold">
                  <BookOpen className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3.5 font-display text-lg font-semibold text-primary-deep">
                  {service.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{service.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Wall of Stories */}
      <section className="bg-white">
        <div className="container-page py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
                Wall of Stories
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-primary-deep sm:text-4xl">
                {showingFeatured ? "Featured stories" : "Stories, voices and updates"}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted">
                Approved stories, announcements and learning shared by our organisation and
                community.
              </p>
            </div>
            <Link href="/stories" className={buttonStyles("secondary", "md")}>
              View all stories
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {storiesToShow.length > 0 ? (
            <div className="mt-9 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {storiesToShow.map((story) => (
                <StoryCard key={story.slug} story={story} />
              ))}
            </div>
          ) : (
            <EmptyState
              className="mt-9"
              icon={<Star className="h-5 w-5" aria-hidden="true" />}
              title="Our Wall of Stories is getting ready"
              description="New stories, updates and announcements will appear here once they are published."
            />
          )}

          {publishedCount > 0 ? (
            <p className="mt-6 text-sm text-muted">
              {publishedCount} published {publishedCount === 1 ? "story" : "stories"} on our Wall of
              Stories.
            </p>
          ) : null}
        </div>
      </section>

      {/* Announcements */}
      {announcements.length > 0 ? (
        <section>
          <div className="container-page py-16">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
                Latest updates
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-primary-deep sm:text-4xl">
                Announcements
              </h2>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {announcements.map((announcement) => (
                <article
                  key={announcement.id}
                  className="flex h-full flex-col rounded-2xl border border-line bg-white p-6 shadow-card"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <Megaphone className="h-5 w-5" aria-hidden="true" />
                    </span>
                    {announcement.pinned ? <Badge variant="gold">Pinned</Badge> : null}
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-primary-deep">
                    {announcement.title}
                  </h3>
                  <p className="mt-2 line-clamp-4 flex-1 whitespace-pre-line text-sm leading-relaxed text-muted">
                    {announcement.body}
                  </p>
                  {announcement.publishedAt ? (
                    <p className="mt-4 text-xs font-medium text-muted">
                      {formatDate(announcement.publishedAt)}
                    </p>
                  ) : null}
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Contact CTA */}
      <section className="container-page pb-4 pt-6">
        <div className="overflow-hidden rounded-[1.5rem] bg-primary-deep text-white sm:rounded-[2rem]">
          <div className="grid gap-6 p-5 sm:gap-8 sm:p-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:items-start lg:gap-12 lg:p-12">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Get in touch</p>
              <h2 className="mt-2 font-display text-2xl font-semibold leading-tight sm:text-3xl lg:text-4xl">
                We&apos;d love to hear from you
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/75 sm:text-base">
                Have a question about our work, or want to speak with our team directly? Reach
                out through any of the channels below or send us a message.
              </p>
              <div className="mt-5 flex flex-col gap-2.5 sm:mt-6 sm:flex-row sm:flex-wrap sm:gap-3">
                <Link
                  href="/contact"
                  className={buttonStyles("gold", "md", "w-full justify-center sm:w-auto")}
                >
                  Send a message
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/talk"
                  className={buttonStyles(
                    "ghost",
                    "md",
                    "w-full justify-center border border-white/25 text-white hover:bg-white/10 sm:w-auto",
                  )}
                >
                  Talk to us anonymously
                </Link>
              </div>
              <p className="mt-5 text-xs leading-relaxed text-white/55 sm:mt-6">
                This platform is not an emergency service. If you or someone else is in immediate
                danger, contact your local emergency services right away.
              </p>
            </div>

            <div className="min-w-0 rounded-2xl bg-white/5 p-3.5 ring-1 ring-white/10 sm:p-5 lg:p-6">
              <ContactChannels compact tone="dark" />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
