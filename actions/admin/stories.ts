"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getClientIp } from "@/lib/ip";
import { requireAdmin } from "@/lib/auth/session";
import { writeAuditLog } from "@/lib/audit";
import { slugify } from "@/lib/utils";
import { sanitizeArticleHtml, stripHtml } from "@/lib/html";
import { validateUploadFile } from "@/lib/media";
import { deleteUpload, saveUpload } from "@/lib/storage";
import { MAX_EDITOR_IMAGE_BYTES } from "@/lib/constants";
import { actionFail, actionOk, type ActionResult } from "@/lib/action-result";
import { fieldErrorsFromZod, firstFieldError } from "@/lib/validation/common";
import { categoryInputSchema, storyInputSchema } from "@/lib/validation/story";

const MAX_GALLERY_IMAGES = 6;

async function uniqueStorySlug(base: string, excludeId?: string): Promise<string> {
  const root = slugify(base) || "story";
  let candidate = root;
  let suffix = 2;

  for (;;) {
    const existing = await prisma.story.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${root}-${suffix}`;
    suffix += 1;
  }
}

function revalidateStoryPaths(slug?: string | null, previousSlug?: string | null) {
  revalidatePath("/");
  revalidatePath("/stories");
  revalidatePath("/admin/stories");
  revalidatePath("/admin");
  if (slug) revalidatePath(`/stories/${slug}`);
  if (previousSlug && previousSlug !== slug) revalidatePath(`/stories/${previousSlug}`);
}

type PendingImage = {
  buffer: Buffer;
  extension: string;
  originalName: string;
  mimeType: string;
  size: number;
};

async function validateImages(
  files: File[],
): Promise<{ ok: true; images: PendingImage[] } | { ok: false; error: string }> {
  const images: PendingImage[] = [];
  for (const file of files) {
    const validated = await validateUploadFile(file, {
      maxBytes: MAX_EDITOR_IMAGE_BYTES,
      imagesOnly: true,
    });
    if (!validated.ok) return validated;
    images.push({
      buffer: validated.file.buffer,
      extension: validated.file.extension,
      originalName: validated.file.originalName,
      mimeType: validated.file.mimeType,
      size: validated.file.size,
    });
  }
  return { ok: true, images };
}

export async function saveStoryAction(
  formData: FormData,
): Promise<ActionResult<{ id: string; slug: string }>> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  const storyId = String(formData.get("storyId") ?? "").trim();
  const intent = String(formData.get("intent") ?? "draft");
  const status = intent === "publish" ? "PUBLISHED" : "DRAFT";

  const parsed = storyInputSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    excerpt: String(formData.get("excerpt") ?? ""),
    content: String(formData.get("content") ?? ""),
    categoryId: String(formData.get("categoryId") ?? ""),
    featured: formData.get("featured") === "true" || formData.get("featured") === "on",
    status,
  });

  if (!parsed.success) {
    return actionFail(firstFieldError(parsed.error), fieldErrorsFromZod(parsed.error));
  }

  const input = parsed.data;
  const content = sanitizeArticleHtml(input.content);
  if (stripHtml(content).length < 20) {
    return actionFail("Write at least a short paragraph of article content.", {
      content: ["Write at least a short paragraph of article content."],
    });
  }

  const existing = storyId
    ? await prisma.story.findUnique({
        where: { id: storyId },
        include: { coverImage: { select: { id: true, storageKey: true } } },
      })
    : null;

  if (storyId && !existing) {
    return actionFail("Story not found. It may have been deleted.");
  }

  let categoryId: string | null = null;
  if (input.categoryId) {
    const category = await prisma.storyCategory.findUnique({
      where: { id: input.categoryId },
      select: { id: true },
    });
    categoryId = category?.id ?? null;
  }

  const coverFile = formData.get("coverImage");
  const coverFiles =
    coverFile instanceof File && coverFile.size > 0 ? [coverFile] : [];
  const galleryFiles = formData
    .getAll("galleryImages")
    .filter((value): value is File => value instanceof File && value.size > 0);

  if (galleryFiles.length > MAX_GALLERY_IMAGES) {
    return actionFail(`You can upload up to ${MAX_GALLERY_IMAGES} additional images.`);
  }

  const coverValidation = await validateImages(coverFiles);
  if (!coverValidation.ok) {
    return actionFail(coverValidation.error, { coverImage: [coverValidation.error] });
  }
  const galleryValidation = await validateImages(galleryFiles);
  if (!galleryValidation.ok) {
    return actionFail(galleryValidation.error, { galleryImages: [galleryValidation.error] });
  }

  const newFiles: PendingImage[] = [...coverValidation.images, ...galleryValidation.images];
  const newKeys: string[] = [];

  try {
    for (const image of newFiles) {
      newKeys.push(
        await saveUpload(image.buffer, {
          extension: image.extension,
          mimeType: image.mimeType,
          kind: "IMAGE",
          visibility: "PUBLIC",
        }),
      );
    }
  } catch (error) {
    console.error("[stories] Failed to store uploaded image:", (error as Error).message);
    await Promise.all(newKeys.map((key) => deleteUpload(key)));
    return actionFail("We could not save the uploaded images. Please try again.");
  }

  const [coverImage] = coverValidation.images;
  const galleryImages = galleryValidation.images;
  const slug = await uniqueStorySlug(input.slug || input.title, existing?.id);

  try {
    const saved = await prisma.$transaction(async (tx) => {
      const storyData = {
        title: input.title,
        slug,
        excerpt: input.excerpt,
        content,
        status: status as "DRAFT" | "PUBLISHED",
        featured: input.featured,
        categoryId,
        publishedAt:
          status === "PUBLISHED" ? (existing?.publishedAt ?? new Date()) : null,
      };

      const story = existing
        ? await tx.story.update({ where: { id: existing.id }, data: storyData })
        : await tx.story.create({
            data: { ...storyData, authorId: admin.id },
          });

      if (coverImage) {
        const attachment = await tx.attachment.create({
          data: {
            storageKey: newKeys[0],
            originalName: coverImage.originalName,
            mimeType: coverImage.mimeType,
            kind: "IMAGE",
            visibility: "PUBLIC",
            size: coverImage.size,
          },
          select: { id: true },
        });
        await tx.story.update({
          where: { id: story.id },
          data: { coverImageId: attachment.id },
        });
      }

      if (galleryImages.length > 0) {
        const keyOffset = coverImage ? 1 : 0;
        for (let index = 0; index < galleryImages.length; index += 1) {
          const image = galleryImages[index];
          await tx.attachment.create({
            data: {
              storageKey: newKeys[keyOffset + index],
              originalName: image.originalName,
              mimeType: image.mimeType,
              kind: "IMAGE",
              visibility: "PUBLIC",
              size: image.size,
              storyId: story.id,
            },
          });
        }
      }

      return story;
    });

    if (existing?.coverImage && coverImage) {
      await prisma.attachment
        .delete({ where: { id: existing.coverImage.id } })
        .catch(() => undefined);
      await deleteUpload(existing.coverImage.storageKey);
    }

    await writeAuditLog({
      actor: admin,
      action: existing
        ? status === "PUBLISHED"
          ? "story.update_published"
          : "story.update_draft"
        : status === "PUBLISHED"
          ? "story.publish"
          : "story.create_draft",
      entityType: "Story",
      entityId: saved.id,
      metadata: { slug: saved.slug, title: saved.title, status },
      ip,
    });

    revalidateStoryPaths(saved.slug, existing?.slug);
    revalidatePath(`/admin/stories/${saved.id}/edit`);
    revalidatePath(`/admin/stories/${saved.id}/preview`);

    return actionOk({ id: saved.id, slug: saved.slug }, status === "PUBLISHED" ? "Story saved and published." : "Draft saved.");
  } catch (error) {
    console.error("[stories] Failed to save story:", (error as Error).message);
    await Promise.all(newKeys.map((key) => deleteUpload(key)));
    return actionFail("We could not save the story. Please try again.");
  }
}

export async function publishStoryAction(storyId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  const story = await prisma.story.findUnique({
    where: { id: storyId },
    select: { id: true, slug: true, status: true, publishedAt: true, title: true },
  });
  if (!story) return actionFail("Story not found.");

  await prisma.story.update({
    where: { id: story.id },
    data: { status: "PUBLISHED", publishedAt: story.publishedAt ?? new Date() },
  });

  await writeAuditLog({
    actor: admin,
    action: "story.publish",
    entityType: "Story",
    entityId: story.id,
    metadata: { slug: story.slug, title: story.title },
    ip,
  });

  revalidateStoryPaths(story.slug);
  revalidatePath(`/admin/stories/${story.id}/edit`);
  revalidatePath(`/admin/stories/${story.id}/preview`);
  return actionOk(undefined, "Story published. It is now live on the Wall of Stories.");
}

export async function unpublishStoryAction(storyId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  const story = await prisma.story.findUnique({
    where: { id: storyId },
    select: { id: true, slug: true, title: true },
  });
  if (!story) return actionFail("Story not found.");

  await prisma.story.update({
    where: { id: story.id },
    data: { status: "DRAFT", publishedAt: null },
  });

  await writeAuditLog({
    actor: admin,
    action: "story.unpublish",
    entityType: "Story",
    entityId: story.id,
    metadata: { slug: story.slug, title: story.title },
    ip,
  });

  revalidateStoryPaths(story.slug);
  revalidatePath(`/admin/stories/${story.id}/edit`);
  revalidatePath(`/admin/stories/${story.id}/preview`);
  return actionOk(undefined, "Story unpublished and moved back to drafts.");
}

export async function archiveStoryAction(storyId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  const story = await prisma.story.findUnique({
    where: { id: storyId },
    select: { id: true, slug: true, title: true },
  });
  if (!story) return actionFail("Story not found.");

  await prisma.story.update({
    where: { id: story.id },
    data: { status: "ARCHIVED", publishedAt: null, featured: false },
  });

  await writeAuditLog({
    actor: admin,
    action: "story.archive",
    entityType: "Story",
    entityId: story.id,
    metadata: { slug: story.slug, title: story.title },
    ip,
  });

  revalidateStoryPaths(story.slug);
  revalidatePath(`/admin/stories/${story.id}/edit`);
  return actionOk(undefined, "Story archived. It no longer appears publicly.");
}

export async function toggleStoryFeaturedAction(storyId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  const story = await prisma.story.findUnique({
    where: { id: storyId },
    select: { id: true, slug: true, featured: true },
  });
  if (!story) return actionFail("Story not found.");

  await prisma.story.update({
    where: { id: story.id },
    data: { featured: !story.featured },
  });

  await writeAuditLog({
    actor: admin,
    action: "story.featured_toggle",
    entityType: "Story",
    entityId: story.id,
    metadata: { featured: !story.featured },
    ip,
  });

  revalidateStoryPaths(story.slug);
  revalidatePath("/admin/stories");
  return actionOk(undefined, story.featured ? "Removed from featured stories." : "Marked as a featured story.");
}

export async function deleteStoryAction(
  storyId: string,
  confirmation: string,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  if (confirmation.trim().toUpperCase() !== "DELETE") {
    return actionFail("Type DELETE to confirm this action.");
  }

  const story = await prisma.story.findUnique({
    where: { id: storyId },
    include: {
      coverImage: { select: { id: true, storageKey: true } },
      galleryImages: { select: { id: true, storageKey: true } },
    },
  });
  if (!story) return actionFail("Story not found.");

  const storedKeys = [
    ...(story.coverImage ? [story.coverImage.storageKey] : []),
    ...story.galleryImages.map((image) => image.storageKey),
  ];

  await prisma.$transaction(async (tx) => {
    await tx.story.delete({ where: { id: story.id } });
    if (story.coverImage) {
      await tx.attachment.delete({ where: { id: story.coverImage.id } }).catch(() => undefined);
    }
  });

  await Promise.all(storedKeys.map((key) => deleteUpload(key)));

  await writeAuditLog({
    actor: admin,
    action: "story.delete",
    entityType: "Story",
    entityId: story.id,
    metadata: { title: story.title, slug: story.slug },
    ip,
  });

  revalidateStoryPaths(story.slug);
  revalidatePath("/admin/stories");
  return actionOk(undefined, "Story deleted.");
}

export async function createCategoryAction(name: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  const parsed = categoryInputSchema.safeParse({ name });
  if (!parsed.success) {
    return actionFail(firstFieldError(parsed.error), fieldErrorsFromZod(parsed.error));
  }

  const slug = slugify(parsed.data.name);
  if (!slug) return actionFail("Enter a valid category name.");

  const existing = await prisma.storyCategory.findFirst({
    where: { OR: [{ name: parsed.data.name }, { slug }] },
    select: { id: true },
  });
  if (existing) return actionFail("A category with this name already exists.");

  const created = await prisma.storyCategory.create({
    data: { name: parsed.data.name, slug },
    select: { id: true },
  });

  await writeAuditLog({
    actor: admin,
    action: "story_category.create",
    entityType: "StoryCategory",
    entityId: created.id,
    metadata: { name: parsed.data.name },
    ip,
  });

  revalidatePath("/admin/stories");
  revalidatePath("/stories");
  return actionOk(undefined, "Category created.");
}

export async function deleteCategoryAction(categoryId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  const ip = getClientIp(await headers());

  const category = await prisma.storyCategory.findUnique({
    where: { id: categoryId },
    select: { id: true, name: true, _count: { select: { stories: true } } },
  });
  if (!category) return actionFail("Category not found.");

  await prisma.storyCategory.delete({ where: { id: category.id } });

  await writeAuditLog({
    actor: admin,
    action: "story_category.delete",
    entityType: "StoryCategory",
    entityId: category.id,
    metadata: { name: category.name, affectedStories: category._count.stories },
    ip,
  });

  revalidatePath("/admin/stories");
  revalidatePath("/stories");
  revalidatePath("/");
  return actionOk(
    undefined,
    category._count.stories > 0
      ? "Category deleted. Its stories are now uncategorised."
      : "Category deleted.",
  );
}
