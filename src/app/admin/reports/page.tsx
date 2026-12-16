"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatINR } from "@/lib/format";

interface ReportData {
  period: string;
  summary: {
    totalRevenue: number;
    orderCount: number;
    validOrderCount: number;
    averageOrderValue: number;
  };
  productSales: Array<{
    productName: string;
    sku: string;
    units: number;
    revenue: number;
  }>;
  categorySales: Array<{
    categoryName: string;
    units: number;
    revenue: number;
  }>;
  inventorySummary: {
    totalVariants: number;
    totalUnitsInStock: number;
    lowStockCount: number;
  };
  customerSummary: {
    totalCustomers: number;
  };
}

export default function AdminReportsPage() {
  const [period, setPeriod] = useState("monthly");
  const [data, setData] = useState<ReportData | null>(null);

  useEffect(() => {
    fetch(`/api/admin/reports?period=${period}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d));
  }, [period]);

  return (
    <AdminShell
      title="Sales & Business Reports"
      actions={
        <div className="flex flex-wrap gap-2">
          <a
            href={`/api/admin/reports?period=${period}&export=orders`}
            className="h-9 px-3.5 rounded-full border border-[var(--ll-charcoal)] bg-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Orders CSV</span>
          </a>
          <a
            href={`/api/admin/reports?period=${period}&export=products`}
            className="h-9 px-3.5 rounded-full border border-[var(--ll-charcoal)] bg-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Products CSV</span>
          </a>
          <a
            href={`/api/admin/reports?period=${period}&export=customers`}
            className="h-9 px-3.5 rounded-full border border-[var(--ll-charcoal)] bg-white text-xs font-medium inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Customers CSV</span>
          </a>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex gap-2">
          {[
            { id: "daily", label: "Daily (24h)" },
            { id: "weekly", label: "Weekly (7d)" },
            { id: "monthly", label: "Monthly (30d)" },
            { id: "annual", label: "Annual (365d)" },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`h-10 px-4 rounded-full text-xs font-medium border ${
                period === p.id
                  ? "bg-[var(--ll-charcoal)] text-white border-[var(--ll-charcoal)]"
                  : "bg-white border-[var(--ll-beige)]"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {data && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 border border-[var(--ll-beige)]">
                <p className="text-xs text-[#7A6A5C]">Period Revenue</p>
                <p className="font-serif text-3xl font-semibold mt-1">
                  {formatINR(data.summary.totalRevenue)}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-[var(--ll-beige)]">
                <p className="text-xs text-[#7A6A5C]">Valid Orders</p>
                <p className="font-serif text-3xl font-semibold mt-1">
                  {data.summary.validOrderCount}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-[var(--ll-beige)]">
                <p className="text-xs text-[#7A6A5C]">Avg Order Value</p>
                <p className="font-serif text-3xl font-semibold mt-1">
                  {formatINR(data.summary.averageOrderValue)}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-5 border border-[var(--ll-beige)]">
                <p className="text-xs text-[#7A6A5C]">Units in Stock</p>
                <p className="font-serif text-3xl font-semibold mt-1">
                  {data.inventorySummary.totalUnitsInStock}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-3">
                <h2 className="font-serif text-xl font-semibold">
                  Product-wise Sales
                </h2>
                {data.productSales.length === 0 ? (
                  <p className="text-xs text-[#6B635B]">No sales in this window.</p>
                ) : (
                  <div className="divide-y divide-[var(--ll-beige)] text-xs">
                    {data.productSales.map((p) => (
                      <div key={p.sku} className="py-2.5 flex justify-between">
                        <span>
                          {p.productName} ({p.units} units)
                        </span>
                        <span className="font-semibold">
                          {formatINR(p.revenue)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-3">
                <h2 className="font-serif text-xl font-semibold">
                  Category-wise Sales
                </h2>
                {data.categorySales.length === 0 ? (
                  <p className="text-xs text-[#6B635B]">No sales in this window.</p>
                ) : (
                  <div className="divide-y divide-[var(--ll-beige)] text-xs">
                    {data.categorySales.map((c) => (
                      <div
                        key={c.categoryName}
                        className="py-2.5 flex justify-between"
                      >
                        <span>
                          {c.categoryName} ({c.units} units)
                        </span>
                        <span className="font-semibold">
                          {formatINR(c.revenue)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
