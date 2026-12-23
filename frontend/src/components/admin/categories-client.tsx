"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Plus, Search } from "lucide-react";
import { ErrorState, LoadingState } from "@/components/ui/async-feedback";
import { CANONICAL_PRODUCT_IMAGES } from "@/data/admin";
import { toSlug } from "@/lib/admin-order-ui";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import { FALLBACK_ORDER_IMAGE } from "@/lib/order-ui";
import { adminService } from "@/services/admin.service";
import { categoryService } from "@/services/category.service";
import type { ApiCategory } from "@/types/api";
import { useAdmin } from "./admin-provider";
import { ConfirmDialog } from "./confirm-dialog";

const CATEGORY_IMG_CHOICES = CANONICAL_PRODUCT_IMAGES.slice(8, 14);

export function CategoriesClient() {
  const { showToast } = useAdmin();

  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [imageUrl, setImageUrl] = useState<string>(CATEGORY_IMG_CHOICES[0]!.url);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    categoryService
      .listCategories(controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setCategories(res.items);
        setLoadError(null);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (
          controller.signal.aborted ||
          (err instanceof ApiError && err.code === "ABORTED")
        ) {
          return;
        }
        setLoadError(getApiErrorMessage(err, "Unable to load categories."));
        setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        cat.slug.toLowerCase().includes(q) ||
        (cat.description ?? "").toLowerCase().includes(q),
    );
  }, [categories, query]);

  const deleteTarget = categories.find((c) => c.id === deleteTargetId);

  function openAdd() {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setIsActive(true);
    setImageUrl(CATEGORY_IMG_CHOICES[0]!.url);
    setError(null);
    setFormOpen(true);
  }

  function openEdit(cat: ApiCategory) {
    setEditingId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description ?? "");
    setIsActive(true);
    setImageUrl(cat.imageUrl ?? CATEGORY_IMG_CHOICES[0]!.url);
    setError(null);
    setFormOpen(true);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanedName = name.trim();
    const cleanedSlug = toSlug(slug || cleanedName);

    if (cleanedName.length < 2) {
      setError("Category name must be at least 2 characters.");
      return;
    }
    if (cleanedSlug.length < 2) {
      setError("A valid URL slug is required.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: cleanedName,
        slug: cleanedSlug,
        description: description.trim() || null,
        imageUrl,
        isActive,
      };
      if (editingId) {
        await adminService.updateCategory(editingId, payload);
        showToast(`Updated category "${cleanedName}"`);
      } else {
        await adminService.createCategory(payload);
        showToast(`Created category "${cleanedName}"`);
      }
      setFormOpen(false);
      setEditingId(null);
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Unable to save category."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteConfirmed() {
    if (!deleteTarget) return;
    setActionError(null);
    try {
      await adminService.deleteCategory(deleteTarget.id);
      showToast(`Deleted category "${deleteTarget.name}"`);
      setDeleteTargetId(null);
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      setDeleteTargetId(null);
      setActionError(
        getApiErrorMessage(
          err,
          "Unable to delete category. Categories containing products cannot be deleted.",
        ),
      );
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-headline-md font-semibold text-deep-charcoal">
            Storefront Categories
          </h2>
          <p className="text-body-sm text-light-on-surface-variant tabular-nums">
            Live catalog taxonomy from Neon PostgreSQL ({categories.length} active categories).
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-full bg-electric-blue px-5 py-2.5 text-label-md font-semibold text-light-on-primary hover:opacity-90 sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Category</span>
        </button>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-[8px] border border-light-error/30 bg-light-error-container/40 px-4 py-3 text-body-sm text-deep-charcoal"
        >
          {actionError}
        </div>
      )}

      {formOpen && (
        <section className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6">
          <h3 className="text-title-lg font-semibold text-deep-charcoal">
            {editingId ? "Edit Category" : "Create Category"}
          </h3>
          <form onSubmit={(e) => void handleSave(e)} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="cat-name" className="block text-label-md font-semibold text-deep-charcoal">
                  Category Name *
                </label>
                <input
                  id="cat-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError(null);
                  }}
                  className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="cat-slug" className="block text-label-md font-semibold text-deep-charcoal">
                  URL Slug
                </label>
                <input
                  id="cat-slug"
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="audio-tech"
                  className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cat-desc" className="block text-label-md font-semibold text-deep-charcoal">
                Description
              </label>
              <input
                id="cat-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex gap-2">
                {CATEGORY_IMG_CHOICES.map((img) => (
                  <button
                    key={img.url}
                    type="button"
                    aria-pressed={imageUrl === img.url}
                    onClick={() => setImageUrl(img.url)}
                    className={
                      imageUrl === img.url
                        ? "relative h-10 w-10 overflow-hidden rounded-[6px] border-2 border-electric-blue"
                        : "relative h-10 w-10 overflow-hidden rounded-[6px] border border-light-outline-variant"
                    }
                  >
                    <Image src={img.url} alt={img.label} fill sizes="40px" className="object-contain p-0.5" />
                  </button>
                ))}
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-body-sm text-deep-charcoal">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded-[4px] accent-electric-blue"
                />
                <span>Active on storefront</span>
              </label>
            </div>

            {error && (
              <p role="alert" className="text-body-sm text-light-error">
                {error}
              </p>
            )}

            <div className="flex gap-2.5">
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-electric-blue px-5 py-2 text-label-md font-semibold text-light-on-primary hover:opacity-90 disabled:opacity-60"
              >
                {saving ? "Saving..." : editingId ? "Update Category" : "Save Category"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setFormOpen(false);
                  setEditingId(null);
                  setError(null);
                }}
                className="rounded-full border border-light-outline-variant px-5 py-2 text-label-md font-semibold text-deep-charcoal hover:border-deep-charcoal"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <LoadingState label="Loading categories..." />
      ) : loadError ? (
        <ErrorState
          title="Unable to load categories"
          message={loadError}
          onRetry={() => {
            setLoading(true);
            setLoadError(null);
            setReloadKey((k) => k + 1);
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest">
          <div className="border-b border-light-outline-variant p-4">
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search categories"
                placeholder="Search categories..."
                className="h-9 w-full rounded-[8px] border border-light-outline-variant bg-warm-ivory pl-9 pr-3 text-body-sm focus:border-electric-blue focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-body-sm">
              <thead>
                <tr className="border-b border-light-outline-variant bg-warm-ivory text-label-md text-light-on-surface-variant">
                  <th className="px-5 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Description</th>
                  <th className="px-4 py-3 font-semibold">Products</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-surface-container-low">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-light-on-surface-variant">
                      No categories match &ldquo;{query}&rdquo;.
                    </td>
                  </tr>
                ) : (
                  filtered.map((cat) => (
                    <tr key={cat.id} className="hover:bg-warm-ivory/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[6px] border border-light-outline-variant bg-light-surface-container-lowest">
                            <Image
                              src={cat.imageUrl ?? FALLBACK_ORDER_IMAGE}
                              alt={cat.name}
                              fill
                              sizes="40px"
                              className="object-contain p-1"
                            />
                          </div>
                          <div>
                            <p className="font-semibold text-deep-charcoal">{cat.name}</p>
                            <p className="text-body-sm text-light-on-surface-variant">
                              /shop?category={cat.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="max-w-xs px-4 py-3.5 text-light-on-surface-variant">
                        {cat.description ?? "—"}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-deep-charcoal tabular-nums">
                        {cat.productCount} products
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-3 text-label-md font-semibold">
                          <button type="button" onClick={() => openEdit(cat)} className="text-electric-blue hover:underline">
                            Edit
                          </button>
                          <button type="button" onClick={() => setDeleteTargetId(cat.id)} className="text-light-error hover:underline">
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category?"
        description={`Permanently delete "${deleteTarget?.name ?? ""}"? Categories containing products cannot be deleted.`}
        confirmLabel="Delete Category"
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={() => void handleDeleteConfirmed()}
      />
    </div>
  );
}
