"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search, Trash2, Edit, Download, FileSpreadsheet } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatINR } from "@/lib/format";

interface AdminProductRow {
  id: string;
  name: string;
  sku: string;
  status: string;
  purchasePrice: number;
  regularPrice: number;
  salePrice: number | null;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  category: { name: string };
  images: Array<{ url: string }>;
  variants: Array<{
    id: string;
    inventory: { stockQty: number; reservedQty: number } | null;
  }>;
  analytics?: {
    unitsSold: number;
    revenue: number;
    profitPerUnit: number;
    marginPct: number;
  };
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProductRow[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async (query = q) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/products?q=${encodeURIComponent(query)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const json = await res.json();
        setProducts(json.products || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load("");
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const quickToggle = async (
    p: AdminProductRow,
    patch: Record<string, unknown>
  ) => {
    await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quickToggle: true, ...patch }),
    });
    await load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this product?")) return;
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json();
      alert(json.error || "Unable to delete product");
    }
    await load();
  };

  return (
    <AdminShell
      title="Products & Variants"
      actions={
        <div className="flex flex-wrap gap-2">
          <a
            href="/api/admin/products/bulk"
            download="avixo-catalog.xlsx"
            className="h-10 px-4 rounded-full border border-[var(--ll-charcoal)] bg-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Excel Export</span>
          </a>
          <Link
            href="/admin/products/bulk"
            className="h-10 px-4 rounded-full border border-[var(--ll-charcoal)] bg-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span className="hidden sm:inline">Bulk / Multi-Add</span>
          </Link>
          <Link
            href="/admin/products/new"
            className="h-10 px-4 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </Link>
        </div>
      }
    >
      <div className="space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load(q);
          }}
          className="flex gap-2 max-w-md"
        >
          <div className="flex-1 flex items-center bg-white border border-[var(--ll-beige)] rounded-full px-3.5 h-10">
            <Search className="w-4 h-4 text-[#7A6A5C]" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name or SKU..."
              className="flex-1 pl-2 text-xs focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-10 px-5 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
          >
            Search
          </button>
        </form>

        <div className="bg-white rounded-2xl border border-[var(--ll-beige)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--ll-ivory)] border-b border-[var(--ll-beige)] text-[#7A6A5C] uppercase">
              <tr>
                <th className="p-4">Product</th>
                <th className="p-4">Purchase / Sell</th>
                <th className="p-4">Margin</th>
                <th className="p-4">Stock</th>
                <th className="p-4">Sales Analytics</th>
                <th className="p-4">Placement Flags</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ll-beige)]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-[#6B635B]">
                    Loading products...
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const totalStock = p.variants.reduce(
                    (s, v) =>
                      s +
                      (v.inventory
                        ? Math.max(0, v.inventory.stockQty - v.inventory.reservedQty)
                        : 0),
                    0
                  );
                  const sell = p.salePrice ?? p.regularPrice;
                  return (
                    <tr key={p.id}>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.images[0]?.url || "/images/prod-baby-romper.jpg"}
                            alt=""
                            className="w-10 h-12 rounded-lg object-cover bg-[var(--ll-ivory)]"
                          />
                          <div>
                            <p className="font-semibold text-sm">{p.name}</p>
                            <p className="text-[#6B635B]">
                              {p.sku} • {p.category.name} • {p.variants.length} var(s)
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold">{formatINR(sell)}</p>
                        <p className="text-[11px] text-[#6B635B]">
                          Cost: {formatINR(p.purchasePrice || 0)}
                        </p>
                      </td>
                      <td className="p-4">
                        <span className="font-semibold text-emerald-700">
                          {p.analytics?.marginPct ?? 0}%
                        </span>
                        <span className="block text-[10px] text-[#6B635B]">
                          {formatINR(p.analytics?.profitPerUnit ?? 0)}/unit
                        </span>
                      </td>
                      <td className="p-4 font-medium">{totalStock} units</td>
                      <td className="p-4">
                        <p className="font-semibold">
                          {p.analytics?.unitsSold ?? 0} sold
                        </p>
                        <p className="text-[11px] text-[#6B635B]">
                          {formatINR(p.analytics?.revenue ?? 0)}
                        </p>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              quickToggle(p, { isFeatured: !p.isFeatured })
                            }
                            className={`px-2 py-0.5 rounded-full text-[10px] border ${
                              p.isFeatured
                                ? "bg-[var(--ll-peach)] border-[var(--ll-peach)] font-semibold"
                                : "bg-white border-[var(--ll-beige)]"
                            }`}
                          >
                            Featured
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              quickToggle(p, { isNewArrival: !p.isNewArrival })
                            }
                            className={`px-2 py-0.5 rounded-full text-[10px] border ${
                              p.isNewArrival
                                ? "bg-[var(--ll-sage)]/40 border-[var(--ll-sage)] font-semibold"
                                : "bg-white border-[var(--ll-beige)]"
                            }`}
                          >
                            New
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              quickToggle(p, { isBestSeller: !p.isBestSeller })
                            }
                            className={`px-2 py-0.5 rounded-full text-[10px] border ${
                              p.isBestSeller
                                ? "bg-[var(--ll-beige)] border-[var(--ll-charcoal)]/30 font-semibold"
                                : "bg-white border-[var(--ll-beige)]"
                            }`}
                          >
                            Best Seller
                          </button>
                        </div>
                      </td>
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() =>
                            quickToggle(p, {
                              status:
                                p.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED",
                            })
                          }
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                            p.status === "PUBLISHED"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-neutral-200 text-neutral-700"
                          }`}
                        >
                          {p.status}
                        </button>
                      </td>
                      <td className="p-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/admin/products/${p.id}/edit`}
                            className="p-2 rounded-lg border border-[var(--ll-beige)] hover:bg-[var(--ll-ivory)]"
                          >
                            <Edit className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(p.id)}
                            className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
