"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FolderPlus, Trash2 } from "lucide-react";
import { createCategoryAction, deleteCategoryAction } from "@/actions/admin/stories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Alert, Spinner } from "@/components/ui/feedback";

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  storyCount: number;
};

export function CategoryManager({ categories }: { categories: CategoryRow[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(
    null,
  );

  const addCategory = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPendingKey("add");
    setFeedback(null);
    try {
      const result = await createCategoryAction(name);
      if (!result.ok) {
        setFeedback({ kind: "error", text: result.message });
        return;
      }
      setName("");
      setFeedback({ kind: "success", text: result.message ?? "Category created." });
      router.refresh();
    } catch {
      setFeedback({ kind: "error", text: "Something went wrong. Please try again." });
    } finally {
      setPendingKey(null);
    }
  };

  const removeCategory = async (category: CategoryRow) => {
    const message =
      category.storyCount > 0
        ? `Delete "${category.name}"? ${category.storyCount} ${category.storyCount === 1 ? "story" : "stories"} will become uncategorised.`
        : `Delete "${category.name}"?`;
    if (!window.confirm(message)) return;

    setPendingKey(`delete-${category.id}`);
    setFeedback(null);
    try {
      const result = await deleteCategoryAction(category.id);
      if (!result.ok) {
        setFeedback({ kind: "error", text: result.message });
        return;
      }
      setFeedback({ kind: "success", text: result.message ?? "Category deleted." });
      router.refresh();
    } catch {
      setFeedback({ kind: "error", text: "Something went wrong. Please try again." });
    } finally {
      setPendingKey(null);
    }
  };

  return (
    <div>
      {feedback ? (
        <Alert variant={feedback.kind} className="mb-4">
          {feedback.text}
        </Alert>
      ) : null}

      <form onSubmit={addCategory} className="flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1">
          <label htmlFor="new-category-name" className="mb-1.5 block text-sm font-semibold text-ink">
            New category
          </label>
          <Input
            id="new-category-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Success stories"
            maxLength={60}
            className="h-10"
          />
        </div>
        <Button type="submit" size="sm" variant="secondary" disabled={pendingKey !== null || name.trim().length < 2}>
          {pendingKey === "add" ? <Spinner /> : <FolderPlus className="h-4 w-4" aria-hidden="true" />}
          Add category
        </Button>
      </form>

      {categories.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No categories yet. Add one above to organise stories.</p>
      ) : (
        <ul className="mt-4 flex flex-wrap gap-2">
          {categories.map((category) => (
            <li
              key={category.id}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-cream/60 py-1 pl-3.5 pr-1.5 text-sm"
            >
              <span className="font-semibold text-ink">{category.name}</span>
              <span className="text-xs text-muted">({category.storyCount})</span>
              <button
                type="button"
                disabled={pendingKey !== null}
                onClick={() => void removeCategory(category)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:opacity-50"
                aria-label={`Delete category ${category.name}`}
                title="Delete category"
              >
                {pendingKey === `delete-${category.id}` ? (
                  <Spinner className="h-3.5 w-3.5" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
