"use client";

import React, { useEffect, useState } from "react";
import { Download, AlertTriangle, ArrowDownCircle, ArrowUpCircle } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";

interface InventoryRow {
  id: string;
  variantId: string;
  stockQty: number;
  reservedQty: number;
  availableQty: number;
  lowStockThreshold: number;
  variant: {
    sku: string;
    product: { name: string };
    size: { name: string };
    colour: { name: string };
  };
}

interface InvTxn {
  id: string;
  type: string;
  deltaQty: number;
  balanceAfter: number;
  note: string | null;
  createdAt: string;
  variant: {
    sku: string;
    product: { name: string };
    size: { name: string };
    colour: { name: string };
  };
}

export default function AdminInventoryPage() {
  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [outOfStock, setOutOfStock] = useState<InventoryRow[]>([]);
  const [lowStock, setLowStock] = useState<InventoryRow[]>([]);
  const [txns, setTxns] = useState<InvTxn[]>([]);
  const [alerts, setAlerts] = useState<
    Array<{ id: string; subject: string | null; body: string; createdAt: string }>
  >([]);
  const [filter, setFilter] = useState<"all" | "low" | "oos">("all");
  const [qtyMap, setQtyMap] = useState<Record<string, string>>({});
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});

  const load = async () => {
    const res = await fetch("/api/admin/inventory", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setRows(json.inventory || []);
      setOutOfStock(json.outOfStock || []);
      setLowStock(json.lowStock || []);
      setTxns(json.transactions || []);
      setAlerts(json.alerts || []);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const handleStockMove = async (variantId: string, direction: "IN" | "OUT") => {
    const raw = Math.abs(Number(qtyMap[variantId] || 0));
    if (!Number.isInteger(raw) || raw <= 0) {
      alert("Enter a positive whole number quantity");
      return;
    }
    const deltaQty = direction === "IN" ? raw : -raw;
    const note =
      noteMap[variantId]?.trim() ||
      (direction === "IN" ? "Stock In (Restock)" : "Stock Out (Manual deduction)");

    const res = await fetch("/api/admin/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variantId, deltaQty, note }),
    });
    if (!res.ok) {
      const j = await res.json();
      alert(j.error || "Stock adjustment failed");
    } else {
      setQtyMap((prev) => ({ ...prev, [variantId]: "" }));
      setNoteMap((prev) => ({ ...prev, [variantId]: "" }));
      await load();
    }
  };

  const visibleRows =
    filter === "oos" ? outOfStock : filter === "low" ? lowStock : rows;

  return (
    <AdminShell
      title="Inventory Management (Stock In / Out)"
      actions={
        <a
          href="/api/admin/inventory?format=csv"
          className="h-10 px-4 rounded-full border border-[var(--ll-charcoal)] text-xs font-medium inline-flex items-center gap-1.5 bg-white"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV</span>
        </a>
      }
    >
      <div className="space-y-6">
        {/* Out of Stock & Low Stock Notifications */}
        {(outOfStock.length > 0 || lowStock.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 space-y-1">
              <p className="text-xs font-semibold text-red-800 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                Out of Stock Notifications ({outOfStock.length})
              </p>
              <p className="text-xs text-red-700">
                {outOfStock.length === 0
                  ? "No out-of-stock variants."
                  : outOfStock
                      .slice(0, 4)
                      .map((o) => `${o.variant.product.name} (${o.variant.size.name})`)
                      .join(", ")}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
              <p className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                Low Stock Alerts ({lowStock.length})
              </p>
              <p className="text-xs text-amber-700">
                Variants at or below threshold require restocking soon.
              </p>
            </div>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "all" as const, label: `All Variants (${rows.length})` },
            { id: "low" as const, label: `Low Stock (${lowStock.length})` },
            { id: "oos" as const, label: `Out of Stock (${outOfStock.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`h-10 px-4 rounded-full text-xs font-medium border ${
                filter === tab.id
                  ? "bg-[var(--ll-charcoal)] text-white border-[var(--ll-charcoal)]"
                  : "bg-white border-[var(--ll-beige)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-[var(--ll-beige)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--ll-ivory)] border-b border-[var(--ll-beige)] text-[#7A6A5C] uppercase">
              <tr>
                <th className="p-4">Product • Size • Colour</th>
                <th className="p-4">SKU</th>
                <th className="p-4">On Hand</th>
                <th className="p-4">Reserved</th>
                <th className="p-4">Available</th>
                <th className="p-4">Stock In / Stock Out</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ll-beige)]">
              {visibleRows.map((r) => (
                <tr key={r.id}>
                  <td className="p-4">
                    <p className="font-semibold text-sm">{r.variant.product.name}</p>
                    <p className="text-[#6B635B]">
                      {r.variant.colour.name} • {r.variant.size.name}
                    </p>
                  </td>
                  <td className="p-4 font-mono">{r.variant.sku}</td>
                  <td className="p-4">{r.stockQty}</td>
                  <td className="p-4">{r.reservedQty}</td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-full font-semibold ${
                        r.availableQty === 0
                          ? "bg-red-100 text-red-700"
                          : r.availableQty <= r.lowStockThreshold
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {r.availableQty === 0 ? "Out of Stock" : r.availableQty}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        placeholder="Qty"
                        value={qtyMap[r.variantId] || ""}
                        onChange={(e) =>
                          setQtyMap((prev) => ({
                            ...prev,
                            [r.variantId]: e.target.value,
                          }))
                        }
                        className="w-16 h-9 px-2 rounded-lg border border-[var(--ll-beige)]"
                      />
                      <input
                        type="text"
                        placeholder="Reason (optional)"
                        value={noteMap[r.variantId] || ""}
                        onChange={(e) =>
                          setNoteMap((prev) => ({
                            ...prev,
                            [r.variantId]: e.target.value,
                          }))
                        }
                        className="w-28 h-9 px-2 rounded-lg border border-[var(--ll-beige)]"
                      />
                      <button
                        type="button"
                        onClick={() => handleStockMove(r.variantId, "IN")}
                        className="h-9 px-3 rounded-full bg-emerald-700 text-white font-medium inline-flex items-center gap-1"
                      >
                        <ArrowDownCircle className="w-3.5 h-3.5" />
                        <span>In</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStockMove(r.variantId, "OUT")}
                        className="h-9 px-3 rounded-full bg-red-600 text-white font-medium inline-flex items-center gap-1"
                      >
                        <ArrowUpCircle className="w-3.5 h-3.5" />
                        <span>Out</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-3">
            <h2 className="font-serif text-xl font-semibold">
              Stock Adjustment History
            </h2>
            <div className="divide-y divide-[var(--ll-beige)] text-xs max-h-80 overflow-y-auto">
              {txns.map((t) => (
                <div key={t.id} className="py-2.5 flex justify-between gap-3">
                  <div>
                    <p className="font-semibold">
                      {t.variant.product.name} ({t.variant.size.name})
                    </p>
                    <p className="text-[#6B635B]">
                      {t.type} • {t.note}
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`font-semibold ${
                        t.deltaQty >= 0 ? "text-emerald-700" : "text-red-700"
                      }`}
                    >
                      {t.deltaQty >= 0 ? `+${t.deltaQty}` : t.deltaQty}
                    </p>
                    <p className="text-[#6B635B]">Bal: {t.balanceAfter}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-3">
            <h2 className="font-serif text-xl font-semibold">
              Automated Stock Alert Log
            </h2>
            <div className="divide-y divide-[var(--ll-beige)] text-xs max-h-80 overflow-y-auto">
              {alerts.map((a) => (
                <div key={a.id} className="py-2.5">
                  <p className="font-semibold">{a.subject}</p>
                  <p className="text-[#6B635B]">{a.body}</p>
                </div>
              ))}
              {alerts.length === 0 && (
                <p className="text-[#6B635B]">No automated stock alerts triggered yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
