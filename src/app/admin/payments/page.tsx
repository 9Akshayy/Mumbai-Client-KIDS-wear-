"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatINR } from "@/lib/format";

interface PaymentRow {
  id: string;
  provider: string;
  method: string;
  status: string;
  amount: number;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  createdAt: string;
  order: { orderNumber: string; customerName: string };
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);

  useEffect(() => {
    fetch("/api/admin/payments", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setPayments(d?.payments || []));
  }, []);

  return (
    <AdminShell title="Payments & Transactions">
      <div className="bg-white rounded-2xl border border-[var(--ll-beige)] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[var(--ll-ivory)] border-b border-[var(--ll-beige)] text-[#7A6A5C] uppercase">
            <tr>
              <th className="p-4">Order #</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Method</th>
              <th className="p-4">Gateway Ref</th>
              <th className="p-4">Status</th>
              <th className="p-4">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--ll-beige)]">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="p-4 font-semibold">{p.order.orderNumber}</td>
                <td className="p-4">{p.order.customerName}</td>
                <td className="p-4">{p.method}</td>
                <td className="p-4 font-mono">
                  {p.razorpayPaymentId || p.razorpayOrderId || "COD"}
                </td>
                <td className="p-4">{p.status}</td>
                <td className="p-4 font-semibold">{formatINR(p.amount)}</td>
              </tr>
            ))}
            {payments.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[#6B635B]">
                  No payment records yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
