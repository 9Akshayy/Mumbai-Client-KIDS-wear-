"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Upload } from "lucide-react";
import { AGE_GROUPS, slugify } from "@/lib/format";

interface VariantRow {
  id?: string;
  sizeId: string;
  colourId: string;
  sku: string;
  barcode?: string;
  priceOverride?: number | null;
  salePriceOverride?: number | null;
  stockQty: number;
  lowStockThreshold: number;
  isActive: boolean;
}

interface ProductFormProps {
  initialProduct?: {
    id: string;
    name: string;
    slug: string;
    sku: string;
    description: string;
    categoryId: string;
    subcategoryId: string | null;
    gender: "BABY" | "BOYS" | "GIRLS" | "UNISEX";
    ageGroup: string;
    brand: string;
    fabric: string;
    materialInfo: string | null;
    careInstructions: string | null;
    tags: string[];
    purchasePrice?: number;
    regularPrice: number;
    salePrice: number | null;
    taxRate: number;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
    isFeatured: boolean;
    isNewArrival: boolean;
    isBestSeller: boolean;
    seoTitle: string | null;
    seoDescription: string | null;
    images: Array<{ url: string; altText: string | null; isPrimary: boolean }>;
    variants: Array<{
      id: string;
      sizeId: string;
      colourId: string;
      sku: string;
      barcode: string | null;
      priceOverride: number | null;
      salePriceOverride: number | null;
      isActive: boolean;
      inventory: { stockQty: number; lowStockThreshold: number } | null;
    }>;
  };
}

export function ProductForm({ initialProduct }: ProductFormProps) {
  const router = useRouter();
  const [categories, setCategories] = useState<
    Array<{
      id: string;
      name: string;
      children: Array<{ id: string; name: string }>;
    }>
  >([]);
  const [sizes, setSizes] = useState<Array<{ id: string; name: string; code: string }>>([]);
  const [colours, setColours] = useState<
    Array<{ id: string; name: string; hexCode: string }>
  >([]);

  const [name, setName] = useState(initialProduct?.name || "");
  const [slug, setSlug] = useState(initialProduct?.slug || "");
  const [sku, setSku] = useState(initialProduct?.sku || "");
  const [description, setDescription] = useState(initialProduct?.description || "");
  const [categoryId, setCategoryId] = useState(initialProduct?.categoryId || "");
  const [subcategoryId, setSubcategoryId] = useState(
    initialProduct?.subcategoryId || ""
  );
  const [gender, setGender] = useState<"BABY" | "BOYS" | "GIRLS" | "UNISEX">(
    initialProduct?.gender || "BOYS"
  );
  const [ageGroup, setAgeGroup] = useState(
    initialProduct?.ageGroup || "5-8 Years"
  );
  const [fabric, setFabric] = useState(
    initialProduct?.fabric || "100% Organic Cotton"
  );
  const [materialInfo, setMaterialInfo] = useState(
    initialProduct?.materialInfo || ""
  );
  const [careInstructions, setCareInstructions] = useState(
    initialProduct?.careInstructions || ""
  );
  const [tagsText, setTagsText] = useState(
    (initialProduct?.tags || []).join(", ")
  );
  const [purchasePrice, setPurchasePrice] = useState(
    String(initialProduct?.purchasePrice ?? 0)
  );
  const [regularPrice, setRegularPrice] = useState(
    String(initialProduct?.regularPrice || 1499)
  );
  const [salePrice, setSalePrice] = useState(
    initialProduct?.salePrice ? String(initialProduct.salePrice) : ""
  );
  const [taxRate, setTaxRate] = useState(String(initialProduct?.taxRate ?? 12));
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED" | "ARCHIVED">(
    initialProduct?.status || "PUBLISHED"
  );
  const [isFeatured, setIsFeatured] = useState(
    initialProduct?.isFeatured ?? false
  );
  const [isNewArrival, setIsNewArrival] = useState(
    initialProduct?.isNewArrival ?? true
  );
  const [isBestSeller, setIsBestSeller] = useState(
    initialProduct?.isBestSeller ?? false
  );
  const [seoTitle, setSeoTitle] = useState(initialProduct?.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(
    initialProduct?.seoDescription || ""
  );

  const [images, setImages] = useState<
    Array<{ url: string; altText: string; isPrimary: boolean }>
  >(
    initialProduct?.images.map((img) => ({
      url: img.url,
      altText: img.altText || "",
      isPrimary: img.isPrimary,
    })) || [{ url: "/images/prod-boys-tee.jpg", altText: "", isPrimary: true }]
  );

  const [variants, setVariants] = useState<VariantRow[]>(
    initialProduct?.variants.map((v) => ({
      id: v.id,
      sizeId: v.sizeId,
      colourId: v.colourId,
      sku: v.sku,
      barcode: v.barcode || "",
      priceOverride: v.priceOverride,
      salePriceOverride: v.salePriceOverride,
      stockQty: v.inventory?.stockQty ?? 0,
      lowStockThreshold: v.inventory?.lowStockThreshold ?? 5,
      isActive: v.isActive,
    })) || []
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => {
        setCategories(d.categories || []);
        setSizes(d.sizes || []);
        setColours(d.colours || []);
        if (!categoryId && d.categories?.[0]?.id) {
          setCategoryId(d.categories[0].id);
        }
        if (variants.length === 0 && d.sizes?.[0]?.id && d.colours?.[0]?.id) {
          setVariants([
            {
              sizeId: d.sizes[0].id,
              colourId: d.colours[0].id,
              sku: `LL-${Date.now().toString().slice(-4)}-V1`,
              stockQty: 10,
              lowStockThreshold: 5,
              isActive: true,
            },
          ]);
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (res.ok && json.url) {
        setImages((prev) => [
          ...prev,
          { url: json.url, altText: name, isPrimary: prev.length === 0 },
        ]);
      } else {
        setError(json.error || "Image upload failed");
      }
    } catch {
      setError("Network error while uploading image.");
    } finally {
      e.target.value = "";
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    const payload = {
      name,
      slug: slug || slugify(name),
      sku,
      description,
      categoryId,
      subcategoryId: subcategoryId || null,
      gender,
      ageGroup,
      brand: "AVIXO",
      fabric,
      materialInfo: materialInfo || null,
      careInstructions: careInstructions || null,
      tags: tagsText
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
      purchasePrice: Number(purchasePrice || 0),
      regularPrice: Number(regularPrice),
      salePrice: salePrice ? Number(salePrice) : null,
      taxRate: Number(taxRate),
      taxCategory: `GST_${taxRate}`,
      status,
      isFeatured,
      isNewArrival,
      isBestSeller,
      seoTitle: seoTitle || null,
      seoDescription: seoDescription || null,
      images: images.map((img, i) => ({
        url: img.url,
        altText: img.altText || name,
        isPrimary: i === 0,
        sortOrder: i,
      })),
      variants: variants.map((v) => ({
        ...(v.id ? { id: v.id } : {}),
        sizeId: v.sizeId,
        colourId: v.colourId,
        sku: v.sku,
        barcode: v.barcode || null,
        priceOverride: v.priceOverride ? Number(v.priceOverride) : null,
        salePriceOverride: v.salePriceOverride
          ? Number(v.salePriceOverride)
          : null,
        stockQty: Number(v.stockQty),
        lowStockThreshold: Number(v.lowStockThreshold),
        isActive: v.isActive,
      })),
    };

    const url = initialProduct
      ? `/api/admin/products/${initialProduct.id}`
      : "/api/admin/products";
    const method = initialProduct ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(json.error || "Failed to save product");
      return;
    }

    router.push("/admin/products");
    router.refresh();
  };

  const selectedParent = categories.find((c) => c.id === categoryId);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Core Info */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
            <h2 className="font-serif text-xl font-semibold">Product Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!initialProduct) setSlug(slugify(e.target.value));
                  }}
                  className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">URL Slug *</label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Master SKU *</label>
                <input
                  type="text"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Description *</label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Fabric *</label>
                <input
                  type="text"
                  required
                  value={fabric}
                  onChange={(e) => setFabric(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Material Notes</label>
                <input
                  type="text"
                  value={materialInfo}
                  onChange={(e) => setMaterialInfo(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Care Instructions</label>
                <input
                  type="text"
                  value={careInstructions}
                  onChange={(e) => setCareInstructions(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
                />
              </div>
            </div>
          </div>

          {/* Images */}
          <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold">Product Images</h2>
              <label className="h-10 px-4 rounded-full bg-[var(--ll-ivory)] border border-[var(--ll-beige)] text-xs font-medium inline-flex items-center gap-2 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? "Uploading..." : "Upload Image"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-2">
              {images.map((img, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt=""
                    className="w-12 h-12 rounded-lg object-cover bg-[var(--ll-ivory)] border border-[var(--ll-beige)]"
                  />
                  <input
                    type="text"
                    value={img.url}
                    onChange={(e) => {
                      const next = [...images];
                      next[idx].url = e.target.value;
                      setImages(next);
                    }}
                    placeholder="/images/..."
                    className="flex-1 h-10 px-3 rounded-xl border border-[var(--ll-beige)] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setImages((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-2 text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setImages((prev) => [
                    ...prev,
                    { url: "/images/prod-baby-romper.jpg", altText: name, isPrimary: false },
                  ])
                }
                className="text-xs underline text-[#5E5750]"
              >
                + Add image URL row
              </button>
            </div>
          </div>

          {/* Variants Matrix */}
          <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-xl font-semibold">
                  Size & Colour Variants
                </h2>
                <p className="text-xs text-[#6B635B]">
                  Independent stock and optional pricing per combination.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      sizeId: sizes[0]?.id || "",
                      colourId: colours[0]?.id || "",
                      sku: `${sku || "LL"}-V${prev.length + 1}`,
                      stockQty: 10,
                      lowStockThreshold: 5,
                      isActive: true,
                    },
                  ])
                }
                className="h-9 px-4 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Variant</span>
              </button>
            </div>

            <div className="space-y-3">
              {variants.map((v, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] grid grid-cols-2 sm:grid-cols-6 gap-2.5 items-end"
                >
                  <div>
                    <label className="block text-[10px] font-medium mb-1">Size</label>
                    <select
                      value={v.sizeId}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].sizeId = e.target.value;
                        setVariants(next);
                      }}
                      className="w-full h-9 px-2 rounded-lg bg-white border border-[var(--ll-beige)] text-xs"
                    >
                      {sizes.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium mb-1">Colour</label>
                    <select
                      value={v.colourId}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].colourId = e.target.value;
                        setVariants(next);
                      }}
                      className="w-full h-9 px-2 rounded-lg bg-white border border-[var(--ll-beige)] text-xs"
                    >
                      {colours.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium mb-1">Variant SKU</label>
                    <input
                      type="text"
                      required
                      value={v.sku}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].sku = e.target.value;
                        setVariants(next);
                      }}
                      className="w-full h-9 px-2.5 rounded-lg bg-white border border-[var(--ll-beige)] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium mb-1">Stock Qty</label>
                    <input
                      type="number"
                      min={0}
                      value={v.stockQty}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].stockQty = Number(e.target.value);
                        setVariants(next);
                      }}
                      className="w-full h-9 px-2.5 rounded-lg bg-white border border-[var(--ll-beige)] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium mb-1">
                      Price Override
                    </label>
                    <input
                      type="number"
                      placeholder="Optional"
                      value={v.priceOverride ?? ""}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].priceOverride = e.target.value
                          ? Number(e.target.value)
                          : null;
                        setVariants(next);
                      }}
                      className="w-full h-9 px-2.5 rounded-lg bg-white border border-[var(--ll-beige)] text-xs"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={variants.length <= 1}
                      onClick={() =>
                        setVariants((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="h-9 px-3 rounded-lg border border-red-200 text-red-600 text-xs disabled:opacity-30"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar Controls */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
            <h2 className="font-serif text-xl font-semibold">Organization</h2>
            <div>
              <label className="block text-xs font-medium mb-1">Status</label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "DRAFT" | "PUBLISHED" | "ARCHIVED")
                }
                className="w-full h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
              >
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category *</label>
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setSubcategoryId("");
                }}
                className="w-full h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            {selectedParent && selectedParent.children.length > 0 && (
              <div>
                <label className="block text-xs font-medium mb-1">Subcategory</label>
                <select
                  value={subcategoryId}
                  onChange={(e) => setSubcategoryId(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
                >
                  <option value="">None</option>
                  {selectedParent.children.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium mb-1">Gender Target</label>
              <select
                value={gender}
                onChange={(e) =>
                  setGender(e.target.value as "BABY" | "BOYS" | "GIRLS" | "UNISEX")
                }
                className="w-full h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
              >
                <option value="BABY">Baby</option>
                <option value="BOYS">Boys</option>
                <option value="GIRLS">Girls</option>
                <option value="UNISEX">Unisex</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Age Group</label>
              <select
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
              >
                {AGE_GROUPS.map((ag) => (
                  <option key={ag} value={ag}>
                    {ag}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Collection Tags (comma separated)
              </label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="casual-wear, festive-wear"
                className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
            </div>

            <div className="space-y-2 pt-2">
              <label className="flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <span>Featured Product</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={isNewArrival}
                  onChange={(e) => setIsNewArrival(e.target.checked)}
                />
                <span>New Arrival</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={isBestSeller}
                  onChange={(e) => setIsBestSeller(e.target.checked)}
                />
                <span>Best Seller</span>
              </label>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
            <h2 className="font-serif text-xl font-semibold">Pricing, Margin & Tax (INR)</h2>
            <div>
              <label className="block text-xs font-medium mb-1">Purchase / Cost Price (₹)</label>
              <input
                type="number"
                min={0}
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Regular Selling Price (₹) *</label>
              <input
                type="number"
                required
                min={1}
                value={regularPrice}
                onChange={(e) => setRegularPrice(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Sale Price (₹)</label>
              <input
                type="number"
                min={1}
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                placeholder="Optional"
                className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
            </div>
            {(() => {
              const effectiveSell = Number(salePrice || regularPrice || 0);
              const cost = Number(purchasePrice || 0);
              const profit = effectiveSell - cost;
              const margin =
                effectiveSell > 0 ? Math.round((profit / effectiveSell) * 100) : 0;
              return (
                <div className="p-3.5 rounded-xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] text-xs flex justify-between items-center">
                  <span>Auto Profit Margin:</span>
                  <strong className={profit >= 0 ? "text-emerald-700" : "text-red-600"}>
                    ₹{profit.toLocaleString("en-IN")} ({margin}%)
                  </strong>
                </div>
              );
            })()}
            <div>
              <label className="block text-xs font-medium mb-1">GST Rate (%)</label>
              <input
                type="number"
                step="0.5"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-3">
            <h2 className="font-serif text-xl font-semibold">SEO Metadata</h2>
            <input
              type="text"
              placeholder="SEO Title"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[var(--ll-beige)] text-xs"
            />
            <textarea
              rows={3}
              placeholder="SEO Meta Description"
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className="w-full p-3 rounded-xl border border-[var(--ll-beige)] text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-12 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium hover:bg-black transition"
          >
            {saving
              ? "Saving Product..."
              : initialProduct
              ? "Update Product"
              : "Publish Product"}
          </button>
        </div>
      </div>
    </form>
  );
}
