"use client";

import React, { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatINR } from "@/lib/format";

interface CouponRow {
  id: string;
  code: string;
  description: string | null;
  type: "FIXED" | "PERCENTAGE";
  value: number;
  minOrderValue: number;
  maxDiscount: number | null;
  usedCount: number;
  usageLimit: number | null;
  expiresAt: string | null;
  isActive: boolean;
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"PERCENTAGE" | "FIXED">("PERCENTAGE");
  const [value, setValue] = useState("15");
  const [minOrderValue, setMinOrderValue] = useState("1500");
  const [maxDiscount, setMaxDiscount] = useState("500");
  const [usageLimit, setUsageLimit] = useState("");
  const [expiresAt, setExpiresAt] = useState("");

  const load = async () => {
    const res = await fetch("/api/admin/coupons", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setCoupons(json.coupons || []);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        description,
        type,
        value: Number(value),
        minOrderValue: Number(minOrderValue || 0),
        maxDiscount: maxDiscount ? Number(maxDiscount) : null,
        usageLimit: usageLimit ? Number(usageLimit) : null,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        isActive: true,
      }),
    });
    if (res.ok) {
      setCode("");
      setDescription("");
      await load();
    } else {
      const j = await res.json();
      alert(j.error || "Failed to create coupon");
    }
  };

  const toggle = async (c: CouponRow) => {
    await fetch("/api/admin/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
    });
    await load();
  };

  const remove = async (id: string) => {
    await fetch(`/api/admin/coupons?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await load();
  };

  return (
    <AdminShell title="Coupon & Promotion Manager">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-3 h-fit"
        >
          <h2 className="font-serif text-xl font-semibold">Create Coupon</h2>
          <input
            type="text"
            required
            placeholder="Code (e.g. SUMMER15)"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm uppercase"
          />
          <input
            type="text"
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={type}
              onChange={(e) =>
                setType(e.target.value as "PERCENTAGE" | "FIXED")
              }
              className="h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
            >
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FIXED">Fixed (₹)</option>
            </select>
            <input
              type="number"
              required
              min={1}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Value"
              className="h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              value={minOrderValue}
              onChange={(e) => setMinOrderValue(e.target.value)}
              placeholder="Min Order (₹)"
              className="h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
            />
            <input
              type="number"
              value={maxDiscount}
              onChange={(e) => setMaxDiscount(e.target.value)}
              placeholder="Max Cap (₹)"
              className="h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
            />
          </div>
          <input
            type="number"
            value={usageLimit}
            onChange={(e) => setUsageLimit(e.target.value)}
            placeholder="Total Usage Limit (optional)"
            className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
          />
          <div>
            <label className="block text-[11px] text-[#6B635B] mb-1">
              Expiry Date (optional)
            </label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full h-11 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
          >
            Create Coupon
          </button>
        </form>

        <div className="lg:col-span-8 bg-white rounded-2xl border border-[var(--ll-beige)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--ll-ivory)] border-b border-[var(--ll-beige)] text-[#7A6A5C] uppercase">
              <tr>
                <th className="p-4">Code</th>
                <th className="p-4">Discount</th>
                <th className="p-4">Min Order</th>
                <th className="p-4">Used</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ll-beige)]">
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td className="p-4">
                    <p className="font-mono font-bold text-sm">{c.code}</p>
                    <p className="text-[#6B635B]">{c.description}</p>
                  </td>
                  <td className="p-4 font-semibold">
                    {c.type === "PERCENTAGE"
                      ? `${c.value}%`
                      : formatINR(c.value)}
                  </td>
                  <td className="p-4">{formatINR(c.minOrderValue)}</td>
                  <td className="p-4">
                    {c.usedCount}
                    {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                  </td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => toggle(c)}
                      className={`px-3 py-1 rounded-full font-semibold ${
                        c.isActive
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-neutral-200 text-neutral-700"
                      }`}
                    >
                      {c.isActive ? "Active" : "Disabled"}
                    </button>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      type="button"
                      onClick={() => remove(c.id)}
                      className="p-2 text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
