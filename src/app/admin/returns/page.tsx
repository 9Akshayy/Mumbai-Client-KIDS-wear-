"use client";

import React, { useEffect, useState } from "react";
import { RotateCcw, PackageCheck } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatINR } from "@/lib/format";

interface ReturnRow {
  id: string;
  type: string;
  reason: string;
  details: string | null;
  status: string;
  refundAmount: number;
  stockRestored: boolean;
  rtoTrackingNumber: string | null;
  rtoStatus: string | null;
  createdAt: string;
  order: { orderNumber: string; customerName: string };
}

export default function AdminReturnsPage() {
  const [returns, setReturns] = useState<ReturnRow[]>([]);
  const [filterType, setFilterType] = useState<"ALL" | "RETURN" | "RTO">("ALL");

  // Log RTO form
  const [orderNumber, setOrderNumber] = useState("");
  const [rtoTracking, setRtoTracking] = useState("");
  const [reason, setReason] = useState("Customer unavailable / Door locked (RTO)");

  const load = async () => {
    const res = await fetch("/api/admin/returns", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setReturns(json.returns || []);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const updateReturn = async (
    id: string,
    payload: Record<string, unknown>
  ) => {
    await fetch("/api/admin/returns", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    await load();
  };

  const handleLogRto = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/returns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderNumber,
        type: "RTO",
        reason,
        rtoTrackingNumber: rtoTracking,
      }),
    });
    if (res.ok) {
      setOrderNumber("");
      setRtoTracking("");
      await load();
    } else {
      const j = await res.json();
      alert(j.error || "Could not log RTO");
    }
  };

  const visible =
    filterType === "ALL"
      ? returns
      : returns.filter((r) => (r.type || "RETURN") === filterType);

  return (
    <AdminShell title="Returns, Refunds & RTO Tracking">
      <div className="space-y-6">
        {/* Log RTO Parcel */}
        <form
          onSubmit={handleLogRto}
          className="bg-white rounded-2xl p-5 border border-[var(--ll-beige)] grid grid-cols-1 sm:grid-cols-4 gap-3 items-end text-xs"
        >
          <div>
            <label className="block font-medium mb-1">Order Number (for RTO) *</label>
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              placeholder="LL-261130-1234"
              className="w-full h-10 px-3 rounded-xl border border-[var(--ll-beige)]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">RTO AWB / Tracking</label>
            <input
              type="text"
              value={rtoTracking}
              onChange={(e) => setRtoTracking(e.target.value)}
              placeholder="RTO Tracking #"
              className="w-full h-10 px-3 rounded-xl border border-[var(--ll-beige)]"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">RTO Reason</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[var(--ll-beige)]"
            />
          </div>
          <button
            type="submit"
            className="h-10 px-5 rounded-full bg-[var(--ll-charcoal)] text-white font-medium inline-flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Log RTO Shipment</span>
          </button>
        </form>

        {/* Filter Tabs */}
        <div className="flex gap-2">
          {(["ALL", "RETURN", "RTO"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`h-9 px-4 rounded-full text-xs font-medium border ${
                filterType === t
                  ? "bg-[var(--ll-charcoal)] text-white border-[var(--ll-charcoal)]"
                  : "bg-white border-[var(--ll-beige)]"
              }`}
            >
              {t === "ALL" ? "All Requests" : t === "RETURN" ? "Customer Returns" : "RTO Parcels"}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="space-y-4">
          {visible.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 border border-[var(--ll-beige)] text-center text-sm text-[#6B635B]">
              No return or RTO records found.
            </div>
          ) : (
            visible.map((r) => (
              <div
                key={r.id}
                className="bg-white rounded-2xl p-5 border border-[var(--ll-beige)] flex flex-col lg:flex-row justify-between gap-4"
              >
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-[var(--ll-ivory)] border border-[var(--ll-beige)] font-semibold">
                      {r.type || "RETURN"}
                    </span>
                    <p className="font-semibold text-sm">
                      {r.order.orderNumber} — {r.order.customerName}
                    </p>
                  </div>
                  <p>
                    <strong>Reason:</strong> {r.reason}
                  </p>
                  {r.rtoTrackingNumber && (
                    <p>
                      <strong>RTO Tracking:</strong> {r.rtoTrackingNumber} (
                      {r.rtoStatus || "INITIATED"})
                    </p>
                  )}
                  <p className="font-semibold">
                    Refund: {formatINR(r.refundAmount)} • Status: {r.status} •{" "}
                    <span
                      className={
                        r.stockRestored ? "text-emerald-700" : "text-amber-700"
                      }
                    >
                      {r.stockRestored ? "Stock Restored ✓" : "Stock Not Restored"}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {["APPROVED", "RECEIVED", "REFUNDED", "REJECTED"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateReturn(r.id, { status: st })}
                      className={`h-9 px-3 rounded-full text-xs font-medium border ${
                        r.status === st
                          ? "bg-[var(--ll-charcoal)] text-white border-[var(--ll-charcoal)]"
                          : "bg-white border-[var(--ll-beige)]"
                      }`}
                    >
                      {st}
                    </button>
                  ))}

                  {r.type === "RTO" && (
                    <select
                      value={r.rtoStatus || "INITIATED"}
                      onChange={(e) =>
                        updateReturn(r.id, { rtoStatus: e.target.value })
                      }
                      className="h-9 px-3 rounded-full border border-[var(--ll-beige)] text-xs"
                    >
                      <option value="INITIATED">RTO Initiated</option>
                      <option value="IN_TRANSIT">RTO In Transit</option>
                      <option value="DELIVERED_TO_WAREHOUSE">
                        Delivered to Warehouse
                      </option>
                      <option value="RESTOCKED">RTO Restocked</option>
                    </select>
                  )}

                  {!r.stockRestored && (
                    <button
                      type="button"
                      onClick={() => updateReturn(r.id, { restockNow: true })}
                      className="h-9 px-3.5 rounded-full bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1"
                    >
                      <PackageCheck className="w-3.5 h-3.5" />
                      <span>Restock Items</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AdminShell>
  );
}
