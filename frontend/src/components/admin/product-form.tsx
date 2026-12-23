"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { ErrorState, LoadingState } from "@/components/ui/async-feedback";
import { CANONICAL_PRODUCT_IMAGES } from "@/data/admin";
import { toSlug } from "@/lib/admin-order-ui";
import { ApiError, getApiErrorMessage } from "@/lib/api-client";
import { adminService } from "@/services/admin.service";
import { categoryService } from "@/services/category.service";
import type { ApiCategory, ApiProductSpec } from "@/types/api";
import { useAdmin } from "./admin-provider";

interface ProductFormProps {
  mode: "create" | "edit";
  productId?: string;
}

interface FormErrors {
  name?: string;
  sku?: string;
  description?: string;
  price?: string;
  compareAtPrice?: string;
  stock?: string;
  categoryId?: string;
}

export function ProductForm({ mode, productId }: ProductFormProps) {
  const router = useRouter();
  const { showToast } = useAdmin();

  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [brand, setBrand] = useState("ShopSphere Studio");
  const [sku, setSku] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [compareAtPrice, setCompareAtPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [reorderThreshold, setReorderThreshold] = useState("10");
  const [categoryId, setCategoryId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [imageUrl, setImageUrl] = useState<string>(CANONICAL_PRODUCT_IMAGES[0].url);
  const [specs, setSpecs] = useState<ApiProductSpec[]>([
    { label: "Warranty", value: "1-Year International" },
  ]);
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    const controller = new AbortController();
    const tasks: [
      ReturnType<typeof categoryService.listCategories>,
      ReturnType<typeof adminService.getProductById> | null,
    ] = [
      categoryService.listCategories(controller.signal),
      mode === "edit" && productId
        ? adminService.getProductById(productId, controller.signal)
        : null,
    ];

    Promise.all([tasks[0], tasks[1]])
      .then(([catRes, prodRes]) => {
        if (controller.signal.aborted) return;
        setCategories(catRes.items);
        if (prodRes) {
          const p = prodRes.product;
          setName(p.name);
          setSlug(p.slug);
          setBrand(p.brand ?? "");
          setSku(p.sku);
          setDescription(p.description);
          setPrice((p.priceCents / 100).toFixed(2));
          setCompareAtPrice(
            p.compareAtPriceCents !== null
              ? (p.compareAtPriceCents / 100).toFixed(2)
              : "",
          );
          setStock(String(p.stockQuantity));
          setReorderThreshold(String(p.reorderThreshold));
          setCategoryId(p.category.id);
          setIsActive(p.isActive);
          setImageUrl(p.imageUrls[0] ?? CANONICAL_PRODUCT_IMAGES[0].url);
          setSpecs(
            p.specs && p.specs.length > 0
              ? p.specs
              : [{ label: "Warranty", value: "1-Year International" }],
          );
        } else {
          setCategoryId(catRes.items[0]?.id ?? "");
        }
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
        setLoadError(getApiErrorMessage(err, "Unable to load product form data."));
        setLoading(false);
      });

    return () => controller.abort();
  }, [mode, productId]);

  if (loading) return <LoadingState label="Loading product form..." />;
  if (loadError) {
    return (
      <ErrorState
        title="Unable to load product"
        message={loadError}
        onRetry={() => router.refresh()}
      />
    );
  }

  async function saveProduct(activeFlag: boolean) {
    const nextErrors: FormErrors = {};
    const priceNum = Number(price);
    const compareNum = compareAtPrice.trim() ? Number(compareAtPrice) : null;
    const qtyNum = Number(stock);

    if (name.trim().length < 2) nextErrors.name = "Product name must be at least 2 characters.";
    if (sku.trim().length < 2) nextErrors.sku = "SKU is required.";
    if (description.trim().length < 10) {
      nextErrors.description = "Description must be at least 10 characters.";
    }
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      nextErrors.price = "Enter a valid non-negative price.";
    }
    if (
      compareNum !== null &&
      (!Number.isFinite(compareNum) || compareNum < priceNum)
    ) {
      nextErrors.compareAtPrice = "Compare-at price must be greater than or equal to selling price.";
    }
    if (!Number.isFinite(qtyNum) || qtyNum < 0) {
      nextErrors.stock = "Stock quantity must be 0 or greater.";
    }
    if (!categoryId) {
      nextErrors.categoryId = "Select a category.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setSaving(true);

    const payload = {
      name: name.trim(),
      slug: toSlug(slug || name),
      brand: brand.trim() || null,
      sku: sku.trim().toUpperCase(),
      description: description.trim(),
      priceCents: Math.round(priceNum * 100),
      compareAtPriceCents: compareNum !== null ? Math.round(compareNum * 100) : null,
      stockQuantity: Math.floor(qtyNum),
      reorderThreshold: Math.max(0, Math.floor(Number(reorderThreshold) || 10)),
      categoryId,
      isActive: activeFlag,
      imageUrls: [imageUrl],
      specs: specs.filter((s) => s.label.trim() && s.value.trim()),
    };

    try {
      if (mode === "edit" && productId) {
        await adminService.updateProduct(productId, payload);
        showToast(`Updated "${payload.name}"`);
      } else {
        await adminService.createProduct(payload);
        showToast(`Created "${payload.name}"`);
      }
      router.push("/admin/products");
    } catch (err: unknown) {
      setSubmitError(getApiErrorMessage(err, "Unable to save product."));
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void saveProduct(isActive);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-2 rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2 text-label-md font-semibold text-deep-charcoal hover:border-deep-charcoal"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Products</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/products"
            className="rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-4 py-2 text-label-md font-semibold text-deep-charcoal hover:border-deep-charcoal"
          >
            Cancel
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveProduct(false)}
            className="rounded-full border border-light-outline-variant bg-light-surface-container-low px-4 py-2 text-label-md font-semibold text-deep-charcoal hover:border-deep-charcoal disabled:opacity-50"
          >
            Save Inactive
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveProduct(true)}
            className="rounded-full bg-electric-blue px-5 py-2 text-label-md font-semibold text-light-on-primary hover:opacity-90 disabled:opacity-50"
          >
            {saving
              ? "Saving..."
              : mode === "edit"
                ? "Update Product"
                : "Publish Product"}
          </button>
        </div>
      </div>

      {submitError && (
        <div
          role="alert"
          className="rounded-[8px] border border-light-error/30 bg-light-error-container/40 px-4 py-3 text-body-sm text-deep-charcoal"
        >
          {submitError}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6">
            <h2 className="text-title-lg font-semibold text-deep-charcoal">
              General Information
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="prod-name" className="block text-label-md font-semibold text-deep-charcoal">
                  Product Name *
                </label>
                <input
                  id="prod-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                  }}
                  className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md"
                />
                {errors.name && <p role="alert" className="text-body-sm text-light-error">{errors.name}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prod-slug" className="block text-label-md font-semibold text-deep-charcoal">
                  Slug
                </label>
                <input
                  id="prod-slug"
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="auto-generated-from-name"
                  className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="prod-brand" className="block text-label-md font-semibold text-deep-charcoal">
                  Brand
                </label>
                <input
                  id="prod-brand"
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prod-sku" className="block text-label-md font-semibold text-deep-charcoal">
                  SKU *
                </label>
                <input
                  id="prod-sku"
                  type="text"
                  value={sku}
                  onChange={(e) => {
                    setSku(e.target.value);
                    if (errors.sku) setErrors((p) => ({ ...p, sku: undefined }));
                  }}
                  placeholder="SS-AUD-105"
                  className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md uppercase"
                />
                {errors.sku && <p role="alert" className="text-body-sm text-light-error">{errors.sku}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prod-desc" className="block text-label-md font-semibold text-deep-charcoal">
                Description *
              </label>
              <textarea
                id="prod-desc"
                rows={4}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) setErrors((p) => ({ ...p, description: undefined }));
                }}
                className="w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low p-3 text-body-md"
              />
              {errors.description && <p role="alert" className="text-body-sm text-light-error">{errors.description}</p>}
            </div>
          </section>

          <section className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6">
            <div>
              <h2 className="text-title-lg font-semibold text-deep-charcoal">
                Product Image
              </h2>
              <p className="text-body-sm text-light-on-surface-variant">
                Select from verified local ShopSphere assets (no file-upload endpoint exists yet).
              </p>
            </div>
            <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-7">
              {CANONICAL_PRODUCT_IMAGES.map((img) => {
                const selected = img.url === imageUrl;
                return (
                  <button
                    key={img.url}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`Select ${img.label} image`}
                    onClick={() => setImageUrl(img.url)}
                    className={
                      selected
                        ? "relative aspect-square overflow-hidden rounded-[8px] border-2 border-electric-blue bg-light-surface-container-lowest"
                        : "relative aspect-square overflow-hidden rounded-[8px] border border-light-outline-variant bg-light-surface-container-lowest hover:border-deep-charcoal"
                    }
                  >
                    <Image src={img.url} alt={img.label} fill sizes="80px" className="object-contain p-1" />
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-title-lg font-semibold text-deep-charcoal">
                Product Specifications
              </h2>
              <button
                type="button"
                onClick={() => setSpecs((prev) => [...prev, { label: "", value: "" }])}
                className="inline-flex items-center gap-1 text-label-md font-semibold text-electric-blue hover:underline"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Row</span>
              </button>
            </div>
            <div className="space-y-2.5">
              {specs.map((spec, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Label"
                    value={spec.label}
                    onChange={(e) =>
                      setSpecs((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row)),
                      )
                    }
                    className="h-9 flex-1 rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-sm"
                  />
                  <input
                    type="text"
                    placeholder="Value"
                    value={spec.value}
                    onChange={(e) =>
                      setSpecs((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, value: e.target.value } : row)),
                      )
                    }
                    className="h-9 flex-1 rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-sm"
                  />
                  <button
                    type="button"
                    aria-label="Remove specification row"
                    onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-light-error hover:bg-light-error-container/50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <section className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5">
            <h2 className="text-title-lg font-semibold text-deep-charcoal">
              Pricing &amp; Inventory
            </h2>

            <div className="space-y-1.5">
              <label htmlFor="prod-price" className="block text-label-md font-semibold text-deep-charcoal">
                Selling Price ($) *
              </label>
              <input
                id="prod-price"
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  if (errors.price) setErrors((p) => ({ ...p, price: undefined }));
                }}
                className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md tabular-nums"
              />
              {errors.price && <p role="alert" className="text-body-sm text-light-error">{errors.price}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prod-compare-price" className="block text-label-md font-semibold text-deep-charcoal">
                Compare-at Price ($)
              </label>
              <input
                id="prod-compare-price"
                type="number"
                step="0.01"
                min="0"
                value={compareAtPrice}
                onChange={(e) => {
                  setCompareAtPrice(e.target.value);
                  if (errors.compareAtPrice) {
                    setErrors((p) => ({ ...p, compareAtPrice: undefined }));
                  }
                }}
                className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md tabular-nums"
              />
              {errors.compareAtPrice && (
                <p role="alert" className="text-body-sm text-light-error">{errors.compareAtPrice}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="prod-stock" className="block text-label-md font-semibold text-deep-charcoal">
                  Stock Qty *
                </label>
                <input
                  id="prod-stock"
                  type="number"
                  min="0"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md tabular-nums"
                />
                {errors.stock && <p role="alert" className="text-body-sm text-light-error">{errors.stock}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prod-reorder" className="block text-label-md font-semibold text-deep-charcoal">
                  Reorder At
                </label>
                <input
                  id="prod-reorder"
                  type="number"
                  min="0"
                  value={reorderThreshold}
                  onChange={(e) => setReorderThreshold(e.target.value)}
                  className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md tabular-nums"
                />
              </div>
            </div>
          </section>

          <section className="space-y-4 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5">
            <h2 className="text-title-lg font-semibold text-deep-charcoal">
              Organization
            </h2>

            <div className="space-y-1.5">
              <label htmlFor="prod-category" className="block text-label-md font-semibold text-deep-charcoal">
                Category *
              </label>
              <select
                id="prod-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.categoryId && <p role="alert" className="text-body-sm text-light-error">{errors.categoryId}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prod-status" className="block text-label-md font-semibold text-deep-charcoal">
                Visibility
              </label>
              <select
                id="prod-status"
                value={isActive ? "active" : "inactive"}
                onChange={(e) => setIsActive(e.target.value === "active")}
                className="h-10 w-full rounded-[8px] border border-light-outline-variant bg-light-surface-container-low px-3 text-body-md"
              >
                <option value="active">Active (Visible in store)</option>
                <option value="inactive">Inactive (Hidden)</option>
              </select>
            </div>
          </section>
        </div>
      </div>
    </form>
  );
}
