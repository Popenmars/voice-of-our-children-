"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extensions";
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Save,
  Send,
  Strikethrough,
  Undo2,
} from "lucide-react";
import { saveStoryAction } from "@/actions/admin/stories";
import { MAX_EDITOR_IMAGE_BYTES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Select, Textarea } from "@/components/ui/form";
import { Alert, Spinner } from "@/components/ui/feedback";

const MAX_GALLERY_IMAGES = 6;

type CategoryOption = { id: string; name: string };

export type StoryEditorInitial = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  categoryId: string | null;
  featured: boolean;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  coverImageId: string | null;
  galleryImages: { id: string; originalName: string }[];
};

function ToolbarButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active ? "true" : undefined}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-40",
        active
          ? "border-primary bg-primary-soft text-primary-deep"
          : "border-line bg-white text-ink hover:border-primary/40",
      )}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <span className="mx-1 h-6 w-px bg-line" aria-hidden="true" />;
}

function EditorToolbar({
  editor,
  uploadingImage,
  onPickImage,
}: {
  editor: Editor | null;
  uploadingImage: boolean;
  onPickImage: () => void;
}) {
  if (!editor) {
    return (
      <div className="flex h-[52px] items-center gap-2 border-b border-line bg-cream/50 px-3 text-xs text-muted">
        <Spinner />
        Loading editor…
      </div>
    );
  }

  const setLink = () => {
    const previous = (editor.getAttributes("link").href as string | undefined) ?? "";
    const input = window.prompt("Link URL (https://... or mailto:...)", previous || "https://");
    if (input === null) return;
    const url = input.trim();
    if (!url) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    if (!/^(https?:\/\/|mailto:)/i.test(url)) {
      window.alert("Links must start with https:// or mailto:.");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="flex flex-wrap items-center gap-1.5 border-b border-line bg-cream/50 px-3 py-2.5"
    >
      <ToolbarButton
        label="Bold"
        active={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <Bold className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Italic"
        active={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <Italic className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Strikethrough"
        active={editor.isActive("strike")}
        onClick={() => editor.chain().focus().toggleStrike().run()}
      >
        <Strikethrough className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton
        label="Heading 2"
        active={editor.isActive("heading", { level: 2 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      >
        <Heading2 className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Heading 3"
        active={editor.isActive("heading", { level: 3 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
      >
        <Heading3 className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton
        label="Bullet list"
        active={editor.isActive("bulletList")}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        <List className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Numbered list"
        active={editor.isActive("orderedList")}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <ListOrdered className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Quote"
        active={editor.isActive("blockquote")}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      >
        <Quote className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Divider line"
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton label="Add or edit link" active={editor.isActive("link")} onClick={setLink}>
        <Link2 className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Insert image"
        disabled={uploadingImage}
        onClick={onPickImage}
      >
        {uploadingImage ? <Spinner /> : <ImagePlus className="h-4 w-4" aria-hidden="true" />}
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton
        label="Undo"
        disabled={!editor.can().undo()}
        onClick={() => editor.chain().focus().undo().run()}
      >
        <Undo2 className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Redo"
        disabled={!editor.can().redo()}
        onClick={() => editor.chain().focus().redo().run()}
      >
        <Redo2 className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
    </div>
  );
}

export function StoryEditor({
  categories,
  story,
}: {
  categories: CategoryOption[];
  story?: StoryEditorInitial;
}) {
  const router = useRouter();

  const [title, setTitle] = useState(story?.title ?? "");
  const [slug, setSlug] = useState(story?.slug ?? "");
  const [excerpt, setExcerpt] = useState(story?.excerpt ?? "");
  const [categoryId, setCategoryId] = useState(story?.categoryId ?? "");
  const [featured, setFeatured] = useState(story?.featured ?? false);

  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [pendingIntent, setPendingIntent] = useState<"draft" | "publish" | null>(null);
  const [coverName, setCoverName] = useState<string | null>(null);
  const [galleryNames, setGalleryNames] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const editorImageInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" },
        },
      }),
      Image,
      Placeholder.configure({ placeholder: "Write the story here…" }),
    ],
    content: story?.content ?? "",
    editorProps: {
      attributes: {
        class: "tiptap",
        "aria-label": "Story content",
      },
    },
  });

  const uploadEditorImage = async (file: File) => {
    setEditorError(null);
    if (!file.type.startsWith("image/")) {
      setEditorError("Choose an image file (JPEG, PNG, WebP or GIF).");
      return;
    }
    if (file.size > MAX_EDITOR_IMAGE_BYTES) {
      setEditorError("Images must be 8 MB or smaller.");
      return;
    }

    setUploadingImage(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/admin/media", { method: "POST", body });
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; message?: string; data?: { url?: string } }
        | null;

      if (!response.ok || !payload?.ok || !payload.data?.url) {
        setEditorError(payload?.message ?? "The image could not be uploaded.");
        return;
      }
      editor?.chain().focus().setImage({ src: payload.data.url, alt: file.name }).run();
    } catch {
      setEditorError("The image could not be uploaded. Check your connection and try again.");
    } finally {
      setUploadingImage(false);
      if (editorImageInputRef.current) editorImageInputRef.current.value = "";
    }
  };

  const save = async (intent: "draft" | "publish") => {
    if (!editor || pendingIntent) return;
    setFormError(null);
    setSuccessMessage(null);
    setErrors({});

    const localErrors: Record<string, string[]> = {};
    if (title.trim().length < 3) {
      localErrors.title = ["Title must be at least 3 characters."];
    }
    if (excerpt.trim().length < 10) {
      localErrors.excerpt = ["Write a short summary of at least 10 characters."];
    }
    if (editor.isEmpty || editor.getText().trim().length < 20) {
      localErrors.content = ["Write at least a short paragraph of article content."];
    }

    const coverFile = coverInputRef.current?.files?.[0] ?? null;
    const galleryFiles = Array.from(galleryInputRef.current?.files ?? []);
    const maxMb = Math.round(MAX_EDITOR_IMAGE_BYTES / (1024 * 1024));

    if (coverFile) {
      if (!coverFile.type.startsWith("image/")) {
        localErrors.coverImage = ["The cover image must be an image file."];
      } else if (coverFile.size > MAX_EDITOR_IMAGE_BYTES) {
        localErrors.coverImage = [`Cover images must be ${maxMb} MB or smaller.`];
      }
    }
    if (galleryFiles.length > MAX_GALLERY_IMAGES) {
      localErrors.galleryImages = [
        `You can upload up to ${MAX_GALLERY_IMAGES} additional images at a time.`,
      ];
    } else if (
      galleryFiles.some(
        (file) => !file.type.startsWith("image/") || file.size > MAX_EDITOR_IMAGE_BYTES,
      )
    ) {
      localErrors.galleryImages = [
        `Each gallery image must be an image file no larger than ${maxMb} MB.`,
      ];
    }

    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      setFormError("Please fix the highlighted fields and try again.");
      return;
    }

    const formData = new FormData();
    if (story) formData.set("storyId", story.id);
    formData.set("intent", intent);
    formData.set("title", title.trim());
    formData.set("slug", slug.trim());
    formData.set("excerpt", excerpt.trim());
    formData.set("categoryId", categoryId);
    formData.set("featured", featured ? "true" : "false");
    formData.set("content", editor.getHTML());
    if (coverFile) formData.set("coverImage", coverFile);
    for (const file of galleryFiles) formData.append("galleryImages", file);

    setPendingIntent(intent);
    try {
      const result = await saveStoryAction(formData);
      if (!result.ok) {
        setFormError(result.message);
        if (result.fieldErrors) setErrors(result.fieldErrors);
        return;
      }

      setSuccessMessage(result.message ?? "Story saved.");
      setCoverName(null);
      setGalleryNames([]);
      if (coverInputRef.current) coverInputRef.current.value = "";
      if (galleryInputRef.current) galleryInputRef.current.value = "";

      if (!story && result.data) {
        router.replace(`/admin/stories/${result.data.id}/edit`);
      }
      router.refresh();
    } catch {
      setFormError("We could not save the story. Please check your connection and try again.");
    } finally {
      setPendingIntent(null);
    }
  };

  const busy = pendingIntent !== null;
  const isPublished = story?.status === "PUBLISHED";

  return (
    <form
      onSubmit={(event) => event.preventDefault()}
      noValidate
      className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]"
    >
      <div className="min-w-0 space-y-6">
        {formError ? (
          <Alert variant="error" data-testid="story-error">
            {formError}
          </Alert>
        ) : null}
        {successMessage ? (
          <Alert variant="success" data-testid="story-success">
            {successMessage}
          </Alert>
        ) : null}

        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-primary-deep">Story details</h2>
          <div className="mt-4 space-y-4">
            <div>
              <Label htmlFor="story-title">Title</Label>
              <Input
                id="story-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="A clear, respectful title"
                maxLength={160}
                aria-invalid={errors.title ? "true" : "false"}
              />
              <FieldError message={errors.title?.[0]} />
            </div>

            <div>
              <Label htmlFor="story-slug">
                URL slug <span className="font-normal text-muted">(optional)</span>
              </Label>
              <Input
                id="story-slug"
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                placeholder="auto-generated-from-the-title"
                maxLength={90}
                aria-invalid={errors.slug ? "true" : "false"}
              />
              <FieldError message={errors.slug?.[0]} />
              <p className="mt-1.5 text-xs text-muted">
                Leave blank and we will create a clean link from the title. Changing it later
                changes the public story URL.
              </p>
            </div>

            <div>
              <Label htmlFor="story-excerpt">Short summary</Label>
              <Textarea
                id="story-excerpt"
                rows={3}
                value={excerpt}
                onChange={(event) => setExcerpt(event.target.value)}
                placeholder="One or two sentences shown on story cards and in search results."
                maxLength={320}
                aria-invalid={errors.excerpt ? "true" : "false"}
              />
              <FieldError message={errors.excerpt?.[0]} />
              <p className="mt-1.5 text-xs text-muted">{excerpt.length}/320 characters</p>
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="px-5 pt-5 sm:px-6">
            <h2 className="font-display text-lg font-semibold text-primary-deep">Article content</h2>
            <p className="mt-1 text-sm text-muted">
              Use headings, lists and quotes to make the story easy to read. Images you insert are
              stored privately and only shown on the public website once the story is published.
            </p>
          </div>

          <div className="mt-4">
            <div className="border-y border-line">
              <EditorToolbar
                editor={editor}
                uploadingImage={uploadingImage}
                onPickImage={() => editorImageInputRef.current?.click()}
              />
              <input
                ref={editorImageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadEditorImage(file);
                }}
              />
              <EditorContent editor={editor} />
            </div>
          </div>

          <div className="px-5 pb-5 pt-4 sm:px-6">
            {editorError ? (
              <Alert variant="error" className="mb-3">
                {editorError}
              </Alert>
            ) : null}
            <FieldError message={errors.content?.[0]} />
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-primary-deep">Images</h2>
          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            <div>
              <Label htmlFor="story-cover">Cover image</Label>
              {story?.coverImageId ? (
                <div className="mb-3 overflow-hidden rounded-xl border border-line bg-cream">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/media/${story.coverImageId}`}
                    alt="Current cover"
                    className="h-36 w-full object-cover"
                  />
                </div>
              ) : null}
              <input
                ref={coverInputRef}
                id="story-cover"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(event) => setCoverName(event.target.files?.[0]?.name ?? null)}
                className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-primary-soft file:px-4 file:py-2 file:text-xs file:font-semibold file:text-primary-deep hover:file:bg-primary/15"
              />
              {coverName ? (
                <p className="mt-2 text-xs text-muted">Selected: {coverName}</p>
              ) : (
                <p className="mt-2 text-xs text-muted">
                  {story?.coverImageId
                    ? "Upload a new image to replace the current cover. Max 8 MB."
                    : "Used on story cards and at the top of the story. Max 8 MB."}
                </p>
              )}
              <FieldError message={errors.coverImage?.[0]} />
            </div>

            <div>
              <Label htmlFor="story-gallery">
                Gallery images <span className="font-normal text-muted">(up to 6)</span>
              </Label>
              {story && story.galleryImages.length > 0 ? (
                <div className="mb-3 grid grid-cols-3 gap-2">
                  {story.galleryImages.map((image) => (
                    <div
                      key={image.id}
                      className="overflow-hidden rounded-lg border border-line bg-cream"
                      title={image.originalName}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/api/media/${image.id}`}
                        alt={image.originalName}
                        className="h-16 w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              ) : null}
              <input
                ref={galleryInputRef}
                id="story-gallery"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(event) =>
                  setGalleryNames(
                    Array.from(event.target.files ?? [])
                      .map((file) => file.name)
                      .slice(0, MAX_GALLERY_IMAGES),
                  )
                }
                className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-primary-soft file:px-4 file:py-2 file:text-xs file:font-semibold file:text-primary-deep hover:file:bg-primary/15"
              />
              {galleryNames.length > 0 ? (
                <p className="mt-2 text-xs text-muted">
                  Selected: {galleryNames.join(", ")}
                </p>
              ) : (
                <p className="mt-2 text-xs text-muted">
                  {story && story.galleryImages.length > 0
                    ? "New images are added to the existing gallery. Max 8 MB each."
                    : "Shown beneath the story in a gallery. Max 8 MB each."}
                </p>
              )}
              <FieldError message={errors.galleryImages?.[0]} />
            </div>
          </div>
        </Card>
      </div>

      <aside className="space-y-5">
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-primary-deep">
              {story ? "Update story" : "Publish story"}
            </h2>
            {story ? (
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
            ) : (
              <Badge variant="neutral">New</Badge>
            )}
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <Label htmlFor="story-category">Category</Label>
              <Select
                id="story-category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                aria-invalid={errors.categoryId ? "true" : "false"}
              >
                <option value="">Uncategorised</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
              <FieldError message={errors.categoryId?.[0]} />
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-line bg-cream/50 p-3 text-sm leading-relaxed text-ink">
              <input
                type="checkbox"
                checked={featured}
                onChange={(event) => setFeatured(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-line accent-primary"
              />
              <span>
                <span className="font-semibold">Feature this story</span>
                <span className="mt-0.5 block text-xs text-muted">
                  Featured stories are highlighted at the top of the Wall of Stories and on the home
                  page.
                </span>
              </span>
            </label>

            <div className="flex flex-col gap-2">
              <Button
                type="button"
                size="md"
                disabled={busy}
                onClick={() => void save("publish")}
                data-testid="story-publish"
              >
                {pendingIntent === "publish" ? (
                  <Spinner />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
                {pendingIntent === "publish"
                  ? "Saving…"
                  : isPublished
                    ? "Update published story"
                    : "Save & publish"}
              </Button>
              <Button
                type="button"
                size="md"
                variant="secondary"
                disabled={busy}
                onClick={() => void save("draft")}
                data-testid="story-draft"
              >
                {pendingIntent === "draft" ? (
                  <Spinner />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                {pendingIntent === "draft"
                  ? "Saving…"
                  : isPublished
                    ? "Unpublish & save as draft"
                    : "Save draft"}
              </Button>
            </div>
          </div>
        </Card>

        <div className="rounded-2xl border border-gold/40 bg-gold-soft/70 p-5 text-sm leading-relaxed text-muted">
          <p className="font-semibold text-primary-deep">Before you publish</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-4">
            <li>Make sure no child or young person can be identified without consent.</li>
            <li>Use respectful, supportive language.</li>
            <li>Read through the preview on smaller screens.</li>
            <li>Only published stories are visible on the public website.</li>
          </ul>
        </div>
      </aside>
    </form>
  );
}
