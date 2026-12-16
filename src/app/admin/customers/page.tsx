"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatINR } from "@/lib/format";

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  orders: Array<{ id: string; totalAmount: number; status: string }>;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);

  const load = async () => {
    const res = await fetch("/api/admin/customers", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setCustomers(json.customers || []);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const toggleActive = async (c: CustomerRow) => {
    await fetch("/api/admin/customers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
    });
    await load();
  };

  return (
    <AdminShell title="Customer Profiles & Directory">
      <div className="bg-white rounded-2xl border border-[var(--ll-beige)] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[var(--ll-ivory)] border-b border-[var(--ll-beige)] text-[#7A6A5C] uppercase">
            <tr>
              <th className="p-4">Customer</th>
              <th className="p-4">Mobile</th>
              <th className="p-4">Orders</th>
              <th className="p-4">Lifetime Spend</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Profile</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--ll-beige)]">
            {customers.map((c) => {
              const spent = c.orders
                .filter((o) => !["CANCELLED", "REFUNDED"].includes(o.status))
                .reduce((s, o) => s + o.totalAmount, 0);
              return (
                <tr key={c.id}>
                  <td className="p-4">
                    <p className="font-semibold text-sm">{c.name}</p>
                    <p className="text-[#6B635B]">{c.email}</p>
                  </td>
                  <td className="p-4">{c.phone || "—"}</td>
                  <td className="p-4">{c.orders.length}</td>
                  <td className="p-4 font-semibold">{formatINR(spent)}</td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => toggleActive(c)}
                      className={`px-3 py-1 rounded-full font-semibold ${
                        c.isActive
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {c.isActive ? "Active" : "Suspended"}
                    </button>
                  </td>
                  <td className="p-4 text-right">
                    <Link
                      href={`/admin/customers/${c.id}`}
                      className="px-3.5 py-1.5 rounded-full bg-[var(--ll-charcoal)] text-white font-medium"
                    >
                      View Profile
                    </Link>
                  </td>
                </tr>
              );
            })}
            {customers.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#6B635B]">
                  No registered customers yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
