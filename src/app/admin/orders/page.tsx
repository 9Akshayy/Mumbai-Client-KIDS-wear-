"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatINR, ORDER_STATUS_LABELS } from "@/lib/format";

interface AdminOrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  guestEmail: string | null;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number;
  createdAt: string;
  user: { email: string } | null;
  items: Array<{ id: string }>;
}

const ORDER_TABS = [
  { label: "All Orders", statuses: [] as string[] },
  { label: "New / Pending", statuses: ["PENDING", "PAYMENT_PENDING", "CONFIRMED"] },
  { label: "Processing / Packed", statuses: ["PROCESSING", "PACKED"] },
  { label: "Shipped", statuses: ["SHIPPED", "OUT_FOR_DELIVERY"] },
  { label: "Delivered", statuses: ["DELIVERED"] },
  { label: "Cancelled / Returned", statuses: ["CANCELLED", "RETURN_REQUESTED", "RETURNED", "REFUNDED"] },
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [activeTab, setActiveTab] = useState(0);

  const load = async () => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (statusFilter) params.set("status", statusFilter);
    const res = await fetch(`/api/admin/orders?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const json = await res.json();
      setOrders(json.orders || []);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const tabStatuses = ORDER_TABS[activeTab]?.statuses || [];
  const filteredOrders =
    tabStatuses.length > 0
      ? orders.filter((o) => tabStatuses.includes(o.status))
      : orders;

  return (
    <AdminShell title="Order Management">
      <div className="space-y-4">
        {/* Quick Order Status Tabs */}
        <div className="flex flex-wrap gap-2">
          {ORDER_TABS.map((t, idx) => (
            <button
              key={t.label}
              type="button"
              onClick={() => setActiveTab(idx)}
              className={`h-9 px-4 rounded-full text-xs font-medium border ${
                activeTab === idx
                  ? "bg-[var(--ll-charcoal)] text-white border-[var(--ll-charcoal)]"
                  : "bg-white border-[var(--ll-beige)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              load();
            }}
            className="flex gap-2 flex-1 min-w-[240px] max-w-md"
          >
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search order #, customer, email..."
              className="flex-1 h-10 px-4 rounded-full bg-white border border-[var(--ll-beige)] text-xs"
            />
            <button
              type="submit"
              className="h-10 px-5 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
            >
              Search
            </button>
          </form>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-4 rounded-full bg-white border border-[var(--ll-beige)] text-xs"
          >
            <option value="">All Exact Statuses</option>
            {Object.entries(ORDER_STATUS_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="bg-white rounded-2xl border border-[var(--ll-beige)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--ll-ivory)] border-b border-[var(--ll-beige)] text-[#7A6A5C] uppercase">
              <tr>
                <th className="p-4">Order #</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Date</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Status</th>
                <th className="p-4">Total</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ll-beige)]">
              {filteredOrders.map((o) => (
                <tr key={o.id}>
                  <td className="p-4 font-semibold">{o.orderNumber}</td>
                  <td className="p-4">
                    <p className="font-medium">{o.customerName}</p>
                    <p className="text-[#6B635B]">{o.user?.email || o.guestEmail}</p>
                  </td>
                  <td className="p-4">
                    {new Date(o.createdAt).toLocaleDateString("en-IN")}
                  </td>
                  <td className="p-4">
                    {o.paymentMethod} • {o.paymentStatus}
                  </td>
                  <td className="p-4">
                    <span className="px-2.5 py-1 rounded-full bg-[var(--ll-ivory)] border border-[var(--ll-beige)] font-medium">
                      {ORDER_STATUS_LABELS[o.status] || o.status}
                    </span>
                  </td>
                  <td className="p-4 font-semibold">{formatINR(o.totalAmount)}</td>
                  <td className="p-4 text-right">
                    <div className="inline-flex gap-2">
                      <a
                        href={`/api/admin/orders/${o.id}/invoice`}
                        className="px-3 py-1.5 rounded-full border border-[var(--ll-beige)] hover:bg-[var(--ll-ivory)] font-medium"
                      >
                        PDF Invoice
                      </a>
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="px-3.5 py-1.5 rounded-full bg-[var(--ll-charcoal)] text-white font-medium"
                      >
                        Manage
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-[#6B635B]">
                    No orders found in this view.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
