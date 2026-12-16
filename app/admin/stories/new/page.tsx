import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { StoryEditor } from "@/components/admin/story-editor";

export const metadata: Metadata = {
  title: "New story",
};

export default async function AdminNewStoryPage() {
  await requireAdmin();

  const categories = await prisma.storyCategory.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <>
      <div className="mb-6">
        <Link
          href="/admin/stories"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Wall of Stories
        </Link>
        <h1 className="mt-3 font-display text-2xl font-semibold text-primary-deep sm:text-3xl">
          Write a new story
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
          Save a draft as many times as you like. Only published stories appear on the public
          website.
        </p>
      </div>

      <StoryEditor categories={categories} />
    </>
  );
}
