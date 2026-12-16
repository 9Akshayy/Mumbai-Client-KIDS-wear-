"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatINR, ORDER_STATUS_LABELS } from "@/lib/format";

interface OverviewData {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    deliveredOrders: number;
    totalCustomers: number;
    totalProducts: number;
    lowStockCount: number;
    outOfStockCount: number;
    totalUnitsInStock: number;
    stockValueCost: number;
    stockValueRetail: number;
    totalCogs: number;
    operatingExpenses: number;
    totalExpenses: number;
    netProfit: number;
  };
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    totalAmount: number;
    status: string;
    paymentMethod: string;
  }>;
  lowStockItems: Array<{
    id: string;
    availableQty: number;
    variant: {
      sku: string;
      product: { name: string };
      size: { name: string };
      colour: { name: string };
    };
  }>;
  monthlyPerformance: Array<{ label: string; revenue: number; orders: number }>;
  dailyPerformance: Array<{ label: string; revenue: number; orders: number }>;
  bestSellingProducts: Array<{
    productId: string;
    name: string;
    slug: string;
    units: number;
    revenue: number;
  }>;
  recentExpenses: Array<{
    id: string;
    title: string;
    category: string;
    amount: number;
    incurredAt: string;
  }>;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [chartMode, setChartMode] = useState<"daily" | "monthly">("monthly");
  const [expTitle, setExpTitle] = useState("");
  const [expCategory, setExpCategory] = useState("Marketing");
  const [expAmount, setExpAmount] = useState("");

  const load = async () => {
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: expTitle,
        category: expCategory,
        amount: Number(expAmount),
      }),
    });
    if (res.ok) {
      setExpTitle("");
      setExpAmount("");
      await load();
    }
  };

  const handleDeleteExpense = async (id: string) => {
    await fetch(`/api/admin/expenses?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await load();
  };

  const chartSeries =
    chartMode === "daily"
      ? data?.dailyPerformance || []
      : data?.monthlyPerformance || [];
  const maxRev = Math.max(1, ...chartSeries.map((m) => m.revenue));

  return (
    <AdminShell title="Dashboard Overview">
      {loading || !data ? (
        <p className="text-sm text-[#6B635B]">Loading live store metrics...</p>
      ) : (
        <div className="space-y-8">
          {/* Primary Financial & Order KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total Sales & Revenue", val: formatINR(data.kpis.totalRevenue) },
              {
                label: "Total Expenses (COGS + OpEx)",
                val: formatINR(data.kpis.totalExpenses),
                sub: `COGS ${formatINR(data.kpis.totalCogs)} • OpEx ${formatINR(data.kpis.operatingExpenses)}`,
              },
              {
                label: "Net Profit",
                val: formatINR(data.kpis.netProfit),
                accent: data.kpis.netProfit >= 0 ? "text-emerald-700" : "text-red-600",
              },
              {
                label: "Total Orders / Customers",
                val: `${data.kpis.totalOrders} / ${data.kpis.totalCustomers}`,
                sub: `${data.kpis.pendingOrders} Pending • ${data.kpis.deliveredOrders} Delivered`,
              },
              {
                label: "Products & Stock Units",
                val: `${data.kpis.totalProducts} / ${data.kpis.totalUnitsInStock}`,
                sub: `Cost Value ${formatINR(data.kpis.stockValueCost)}`,
              },
              {
                label: "Retail Stock Value",
                val: formatINR(data.kpis.stockValueRetail),
              },
              {
                label: "Low Stock Variants",
                val: String(data.kpis.lowStockCount),
              },
              {
                label: "Out of Stock Variants",
                val: String(data.kpis.outOfStockCount),
                accent: data.kpis.outOfStockCount > 0 ? "text-red-600" : "",
              },
            ].map((k) => (
              <div
                key={k.label}
                className="bg-white rounded-2xl p-5 border border-[var(--ll-beige)]"
              >
                <p className="text-[11px] uppercase tracking-wider text-[#7A6A5C] font-semibold">
                  {k.label}
                </p>
                <p className={`font-serif text-2xl sm:text-3xl font-semibold mt-1 ${k.accent || ""}`}>
                  {k.val}
                </p>
                {k.sub && <p className="text-[11px] text-[#6B635B] mt-1">{k.sub}</p>}
              </div>
            ))}
          </div>

          {/* Daily / Monthly Sales Analytics */}
          <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-xl font-semibold">
                {chartMode === "daily" ? "Daily Sales Analytics (14 Days)" : "Monthly Sales Analytics"}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setChartMode("daily")}
                  className={`h-9 px-4 rounded-full text-xs font-medium border ${
                    chartMode === "daily"
                      ? "bg-[var(--ll-charcoal)] text-white border-[var(--ll-charcoal)]"
                      : "bg-white border-[var(--ll-beige)]"
                  }`}
                >
                  Daily
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode("monthly")}
                  className={`h-9 px-4 rounded-full text-xs font-medium border ${
                    chartMode === "monthly"
                      ? "bg-[var(--ll-charcoal)] text-white border-[var(--ll-charcoal)]"
                      : "bg-white border-[var(--ll-beige)]"
                  }`}
                >
                  Monthly
                </button>
              </div>
            </div>
            {chartSeries.length === 0 ? (
              <p className="text-xs text-[#6B635B]">
                Sales bar chart populates automatically as customer orders are placed.
              </p>
            ) : (
              <div className="flex items-end gap-3 h-44 pt-4 overflow-x-auto">
                {chartSeries.map((m) => (
                  <div
                    key={m.label}
                    className="flex-1 min-w-[54px] flex flex-col items-center gap-2 h-full justify-end"
                  >
                    <span className="text-[10px] font-medium">
                      {formatINR(m.revenue)}
                    </span>
                    <div
                      className="w-full max-w-[48px] rounded-t-xl bg-[var(--ll-peach)]"
                      style={{
                        height: `${Math.max(8, Math.round((m.revenue / maxRev) * 100))}%`,
                      }}
                    />
                    <span className="text-[10px] text-[#6B635B]">{m.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Best-Selling Products */}
            <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold">Best-Selling Products</h2>
                <Link href="/admin/products" className="text-xs underline">
                  Product Analytics
                </Link>
              </div>
              {data.bestSellingProducts.length === 0 ? (
                <p className="text-xs text-[#6B635B]">No product sales recorded yet.</p>
              ) : (
                <div className="divide-y divide-[var(--ll-beige)] text-xs">
                  {data.bestSellingProducts.map((bp, idx) => (
                    <div key={bp.productId} className="py-3 flex justify-between items-center">
                      <div>
                        <p className="font-semibold">
                          #{idx + 1} {bp.name}
                        </p>
                        <p className="text-[#6B635B]">{bp.units} unit(s) sold</p>
                      </div>
                      <span className="font-semibold">{formatINR(bp.revenue)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Business Expenses Tracker */}
            <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
              <h2 className="font-serif text-xl font-semibold">
                Operating Expenses Tracker
              </h2>
              <form onSubmit={handleAddExpense} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  required
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="Expense (e.g. Meta Ads)"
                  className="flex-1 min-w-[140px] h-10 px-3 rounded-xl border border-[var(--ll-beige)] text-xs"
                />
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="h-10 px-3 rounded-xl border border-[var(--ll-beige)] text-xs"
                >
                  <option value="Marketing">Marketing</option>
                  <option value="Packaging">Packaging</option>
                  <option value="Shipping">Shipping</option>
                  <option value="Studio">Studio</option>
                  <option value="Operations">Operations</option>
                </select>
                <input
                  type="number"
                  required
                  min={1}
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="₹ Amount"
                  className="w-24 h-10 px-3 rounded-xl border border-[var(--ll-beige)] text-xs"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </form>
              <div className="divide-y divide-[var(--ll-beige)] text-xs">
                {data.recentExpenses.map((ex) => (
                  <div key={ex.id} className="py-2.5 flex justify-between items-center">
                    <div>
                      <p className="font-medium">{ex.title}</p>
                      <p className="text-[#6B635B]">{ex.category}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">{formatINR(ex.amount)}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(ex.id)}
                        className="text-red-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {data.recentExpenses.length === 0 && (
                  <p className="text-[#6B635B] py-2">No operating expenses logged yet.</p>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Orders */}
            <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold">Recent Orders</h2>
                <Link href="/admin/orders" className="text-xs underline">
                  Manage Orders
                </Link>
              </div>
              {data.recentOrders.length === 0 ? (
                <p className="text-xs text-[#6B635B]">No orders recorded yet.</p>
              ) : (
                <div className="divide-y divide-[var(--ll-beige)]">
                  {data.recentOrders.map((o) => (
                    <Link
                      key={o.id}
                      href={`/admin/orders/${o.id}`}
                      className="py-3 flex items-center justify-between text-xs hover:bg-[var(--ll-ivory)] px-2 rounded-lg"
                    >
                      <div>
                        <p className="font-semibold">{o.orderNumber}</p>
                        <p className="text-[#6B635B]">
                          {o.customerName} • {o.paymentMethod}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">{formatINR(o.totalAmount)}</p>
                        <span className="text-[#4B6341]">
                          {ORDER_STATUS_LABELS[o.status] || o.status}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Low-Stock Alerts */}
            <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold">Low-Stock Alerts</h2>
                <Link href="/admin/inventory" className="text-xs underline">
                  Adjust Stock
                </Link>
              </div>
              {data.lowStockItems.length === 0 ? (
                <p className="text-xs text-[#4B6341]">
                  All variants are above low-stock thresholds.
                </p>
              ) : (
                <div className="divide-y divide-[var(--ll-beige)]">
                  {data.lowStockItems.map((i) => (
                    <div
                      key={i.id}
                      className="py-3 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-semibold">{i.variant.product.name}</p>
                        <p className="text-[#6B635B]">
                          {i.variant.colour.name} • {i.variant.size.name} ({i.variant.sku})
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full font-semibold ${
                          i.availableQty === 0
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {i.availableQty === 0 ? "Out of Stock" : `${i.availableQty} left`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
