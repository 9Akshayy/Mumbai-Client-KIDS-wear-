"use client";

import React, { useState } from "react";
import { Download, Upload, Plus, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AGE_GROUPS, slugify } from "@/lib/format";

interface QuickRow {
  ProductName: string;
  MasterSKU: string;
  CategorySlug: string;
  Gender: "BABY" | "BOYS" | "GIRLS" | "UNISEX";
  AgeGroup: string;
  Fabric: string;
  PurchasePrice: number;
  RegularPrice: number;
  SalePrice: string;
  SizeCode: string;
  ColourName: string;
  StockQty: number;
}

const emptyRow = (): QuickRow => ({
  ProductName: "",
  MasterSKU: "",
  CategorySlug: "boys-collection",
  Gender: "BOYS",
  AgeGroup: "5-8 Years",
  Fabric: "100% Organic Cotton",
  PurchasePrice: 450,
  RegularPrice: 999,
  SalePrice: "",
  SizeCode: "5Y",
  ColourName: "Warm Ivory",
  StockQty: 10,
});

export default function AdminBulkProductsPage() {
  const [rows, setRows] = useState<QuickRow[]>([emptyRow(), emptyRow()]);
  const [file, setFile] = useState<File | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleExcelUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setSubmitting(true);
    setStatusMsg("");
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/products/bulk", {
      method: "POST",
      body: fd,
    });
    const json = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setStatusMsg(json.error || "Upload failed");
    } else {
      setStatusMsg(
        `Excel import complete: ${json.createdCount} created, ${json.updatedCount} updated.${
          json.errors?.length ? ` Warnings: ${json.errors.join(" | ")}` : ""
        }`
      );
      setFile(null);
    }
  };

  const handleMultiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const valid = rows.filter((r) => r.ProductName.trim() && r.MasterSKU.trim());
    if (valid.length === 0) return;
    setSubmitting(true);
    setStatusMsg("");
    const res = await fetch("/api/admin/products/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rows: valid.map((r) => ({
          ...r,
          Slug: slugify(r.ProductName),
          SalePrice: r.SalePrice ? Number(r.SalePrice) : null,
        })),
      }),
    });
    const json = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setStatusMsg(json.error || "Multi-add failed");
    } else {
      setStatusMsg(
        `Batch saved: ${json.createdCount} new products created, ${json.updatedCount} updated.`
      );
      setRows([emptyRow()]);
    }
  };

  return (
    <AdminShell
      title="Bulk Excel & Multi-Product Add"
      actions={
        <a
          href="/api/admin/products/bulk"
          download="avixo-catalog.xlsx"
          className="h-10 px-4 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium inline-flex items-center gap-1.5"
        >
          <Download className="w-4 h-4" />
          <span>Download Catalog / Template (.xlsx)</span>
        </a>
      }
    >
      <div className="space-y-8">
        {statusMsg && (
          <div className="p-4 rounded-2xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] text-sm font-medium">
            {statusMsg}
          </div>
        )}

        {/* Excel Upload */}
        <form
          onSubmit={handleExcelUpload}
          className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4"
        >
          <h2 className="font-serif text-xl font-semibold">
            1. Bulk Excel (.xlsx / .csv) Upload
          </h2>
          <p className="text-xs text-[#6B635B]">
            Download the Excel file above to view the exact column schema, edit or
            append product & variant rows, and upload it here.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="text-xs"
            />
            <button
              type="submit"
              disabled={!file || submitting}
              className="h-10 px-5 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Upload className="w-4 h-4" />
              <span>{submitting ? "Importing..." : "Upload & Import"}</span>
            </button>
          </div>
        </form>

        {/* Multi-Product Grid */}
        <form
          onSubmit={handleMultiSubmit}
          className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl font-semibold">
                2. Add Multiple Products Grid
              </h2>
              <p className="text-xs text-[#6B635B]">
                Quickly create multiple SKUs in one batch with automatic margin calculation.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRows((prev) => [...prev, emptyRow()])}
              className="h-9 px-4 rounded-full border border-[var(--ll-charcoal)] text-xs font-medium inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Row</span>
            </button>
          </div>

          <div className="space-y-3 overflow-x-auto">
            {rows.map((r, idx) => {
              const margin =
                r.RegularPrice > 0
                  ? Math.round(
                      (((Number(r.SalePrice) || r.RegularPrice) - r.PurchasePrice) /
                        (Number(r.SalePrice) || r.RegularPrice)) *
                        100
                    )
                  : 0;
              return (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] grid grid-cols-2 sm:grid-cols-6 lg:grid-cols-11 gap-2 items-end text-xs min-w-[900px]"
                >
                  <div className="col-span-2">
                    <label className="block text-[10px] mb-1">Product Name</label>
                    <input
                      type="text"
                      value={r.ProductName}
                      onChange={(e) => {
                        const next = [...rows];
                        next[idx].ProductName = e.target.value;
                        setRows(next);
                      }}
                      className="w-full h-9 px-2.5 rounded-lg bg-white border border-[var(--ll-beige)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] mb-1">Master SKU</label>
                    <input
                      type="text"
                      value={r.MasterSKU}
                      onChange={(e) => {
                        const next = [...rows];
                        next[idx].MasterSKU = e.target.value;
                        setRows(next);
                      }}
                      className="w-full h-9 px-2.5 rounded-lg bg-white border border-[var(--ll-beige)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] mb-1">Gender</label>
                    <select
                      value={r.Gender}
                      onChange={(e) => {
                        const next = [...rows];
                        next[idx].Gender = e.target.value as QuickRow["Gender"];
                        setRows(next);
                      }}
                      className="w-full h-9 px-2 rounded-lg bg-white border border-[var(--ll-beige)]"
                    >
                      <option value="BABY">Baby</option>
                      <option value="BOYS">Boys</option>
                      <option value="GIRLS">Girls</option>
                      <option value="UNISEX">Unisex</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] mb-1">Age</label>
                    <select
                      value={r.AgeGroup}
                      onChange={(e) => {
                        const next = [...rows];
                        next[idx].AgeGroup = e.target.value;
                        setRows(next);
                      }}
                      className="w-full h-9 px-2 rounded-lg bg-white border border-[var(--ll-beige)]"
                    >
                      {AGE_GROUPS.map((ag) => (
                        <option key={ag} value={ag}>
                          {ag}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] mb-1">Purchase ₹</label>
                    <input
                      type="number"
                      value={r.PurchasePrice}
                      onChange={(e) => {
                        const next = [...rows];
                        next[idx].PurchasePrice = Number(e.target.value);
                        setRows(next);
                      }}
                      className="w-full h-9 px-2 rounded-lg bg-white border border-[var(--ll-beige)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] mb-1">Selling ₹</label>
                    <input
                      type="number"
                      value={r.RegularPrice}
                      onChange={(e) => {
                        const next = [...rows];
                        next[idx].RegularPrice = Number(e.target.value);
                        setRows(next);
                      }}
                      className="w-full h-9 px-2 rounded-lg bg-white border border-[var(--ll-beige)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] mb-1">Size Code</label>
                    <input
                      type="text"
                      value={r.SizeCode}
                      onChange={(e) => {
                        const next = [...rows];
                        next[idx].SizeCode = e.target.value;
                        setRows(next);
                      }}
                      className="w-full h-9 px-2 rounded-lg bg-white border border-[var(--ll-beige)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] mb-1">Stock</label>
                    <input
                      type="number"
                      value={r.StockQty}
                      onChange={(e) => {
                        const next = [...rows];
                        next[idx].StockQty = Number(e.target.value);
                        setRows(next);
                      }}
                      className="w-full h-9 px-2 rounded-lg bg-white border border-[var(--ll-beige)]"
                    />
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-700 pb-2">
                    {margin}% margin
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        setRows((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-2 text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-11 px-6 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
          >
            {submitting ? "Saving Batch..." : "Save All Products"}
          </button>
        </form>
      </div>
    </AdminShell>
  );
}
