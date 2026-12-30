"use client";

import React, { useEffect, useState } from "react";
import { Trash2, Edit, Upload, FolderOpen } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { slugify } from "@/lib/format";

interface CatRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  isCollection: boolean;
  isActive: boolean;
  parent: { id: string; name: string } | null;
  _count: { products: number; subProducts: number };
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CatRow[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [parentId, setParentId] = useState("");
  const [displayOrder, setDisplayOrder] = useState("1");
  const [isCollection, setIsCollection] = useState(false);

  // Category-wise Product Management
  const [selectedCat, setSelectedCat] = useState<CatRow | null>(null);
  const [assignedProducts, setAssignedProducts] = useState<
    Array<{ id: string; name: string; sku: string; status: string }>
  >([]);
  const [allProducts, setAllProducts] = useState<
    Array<{ id: string; name: string; sku: string }>
  >([]);
  const [assignProductId, setAssignProductId] = useState("");

  const load = async () => {
    const res = await fetch("/api/admin/categories", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setCategories(json.categories || []);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const loadCategoryProducts = async (cat: CatRow) => {
    setSelectedCat(cat);
    const res = await fetch(
      `/api/admin/categories?categoryId=${encodeURIComponent(cat.id)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const json = await res.json();
      setAssignedProducts(json.assigned || []);
      setAllProducts(json.allProducts || []);
      if (json.allProducts?.[0]?.id) setAssignProductId(json.allProducts[0].id);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (res.ok && json.url) setImageUrl(json.url);
      else alert(json.error || "Category image upload failed.");
    } catch {
      alert("Network error uploading category image.");
    } finally {
      e.target.value = "";
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setImageUrl("");
    setParentId("");
    setDisplayOrder("1");
    setIsCollection(false);
  };

  const startEdit = (c: CatRow) => {
    setEditingId(c.id);
    setName(c.name);
    setSlug(c.slug);
    setDescription(c.description || "");
    setImageUrl(c.imageUrl || "");
    setParentId(c.parent?.id || "");
    setDisplayOrder(String(c.displayOrder));
    setIsCollection(c.isCollection);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...(editingId ? { id: editingId } : {}),
      name,
      slug: slug || slugify(name),
      description: description || null,
      imageUrl: imageUrl || null,
      parentId: parentId || null,
      displayOrder: Number(displayOrder),
      isCollection,
      isActive: true,
    };

    const res = await fetch("/api/admin/categories", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      resetForm();
      await load();
    } else {
      const j = await res.json();
      alert(j.error || "Error saving category");
    }
  };

  const handleAssignProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCat || !assignProductId) return;
    await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "ASSIGN_PRODUCT",
        categoryId: selectedCat.id,
        productId: assignProductId,
      }),
    });
    await loadCategoryProducts(selectedCat);
    await load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this category?")) return;
    const res = await fetch(`/api/admin/categories?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const j = await res.json();
      alert(j.error || "Cannot delete category");
    }
    await load();
  };

  const parents = categories.filter((c) => !c.parent && !c.isCollection);

  return (
    <AdminShell title="Category & Subcategory Management">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-4 bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-3 h-fit"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold">
              {editingId ? "Edit Category" : "Add Category"}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs underline">
                Cancel
              </button>
            )}
          </div>
          <input
            type="text"
            required
            placeholder="Category Name *"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!editingId) setSlug(slugify(e.target.value));
            }}
            className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
          />
          <input
            type="text"
            required
            placeholder="Slug *"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
          />
          <textarea
            rows={2}
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3 rounded-xl border border-[var(--ll-beige)] text-xs"
          />
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Category Image URL"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="flex-1 h-10 px-3 rounded-xl border border-[var(--ll-beige)] text-xs"
              />
              <label className="h-10 px-3 rounded-xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] text-xs inline-flex items-center gap-1 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
          <select
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
          >
            <option value="">None (Top-level)</option>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>
                Subcategory of {p.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={displayOrder}
            onChange={(e) => setDisplayOrder(e.target.value)}
            placeholder="Display Order"
            className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
          />
          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={isCollection}
              onChange={(e) => setIsCollection(e.target.checked)}
            />
            <span>Mark as Curated Collection</span>
          </label>
          <button
            type="submit"
            className="w-full h-11 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
          >
            {editingId ? "Update Category" : "Save Category"}
          </button>
        </form>

        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-2xl border border-[var(--ll-beige)] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--ll-ivory)] border-b border-[var(--ll-beige)] text-[#7A6A5C] uppercase">
                <tr>
                  <th className="p-4">Category</th>
                  <th className="p-4">Hierarchy</th>
                  <th className="p-4">Order</th>
                  <th className="p-4">Products</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ll-beige)]">
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        {c.imageUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={c.imageUrl}
                            alt=""
                            className="w-9 h-9 rounded-lg object-cover bg-[var(--ll-ivory)]"
                          />
                        )}
                        <div>
                          <p className="font-semibold text-sm">{c.name}</p>
                          <p className="text-[#6B635B]">/{c.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      {c.isCollection
                        ? "Collection"
                        : c.parent
                        ? `Sub of ${c.parent.name}`
                        : "Primary"}
                    </td>
                    <td className="p-4">{c.displayOrder}</td>
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => loadCategoryProducts(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--ll-ivory)] border border-[var(--ll-beige)] hover:border-[var(--ll-charcoal)]"
                      >
                        <FolderOpen className="w-3 h-3" />
                        <span>{c._count.products + c._count.subProducts} items</span>
                      </button>
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(c)}
                          className="p-2 rounded-lg hover:bg-[var(--ll-ivory)]"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selectedCat && (
            <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-xl font-semibold">
                  Products in “{selectedCat.name}”
                </h3>
                <button
                  type="button"
                  onClick={() => setSelectedCat(null)}
                  className="text-xs underline"
                >
                  Close
                </button>
              </div>
              <form onSubmit={handleAssignProduct} className="flex flex-wrap gap-2">
                <select
                  value={assignProductId}
                  onChange={(e) => setAssignProductId(e.target.value)}
                  className="flex-1 min-w-[200px] h-10 px-3 rounded-xl border border-[var(--ll-beige)] text-xs"
                >
                  {allProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
                >
                  Assign Product to Category
                </button>
              </form>
              <div className="divide-y divide-[var(--ll-beige)] text-xs">
                {assignedProducts.map((ap) => (
                  <div key={ap.id} className="py-2 flex justify-between">
                    <span className="font-medium">{ap.name}</span>
                    <span className="text-[#6B635B]">
                      {ap.sku} • {ap.status}
                    </span>
                  </div>
                ))}
                {assignedProducts.length === 0 && (
                  <p className="text-[#6B635B] py-2">
                    No products currently assigned to this category.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
