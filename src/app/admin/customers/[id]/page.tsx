"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatINR, ORDER_STATUS_LABELS } from "@/lib/format";

interface CustomerDetail {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  profile: {
    marketingOptIn: boolean;
    whatsappOptIn: boolean;
    notes: string | null;
  } | null;
  addresses: Array<{
    id: string;
    label: string | null;
    houseNumber: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
  }>;
  orders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    totalAmount: number;
    createdAt: string;
  }>;
  returnRequests: Array<{
    id: string;
    type: string;
    reason: string;
    status: string;
    order: { orderNumber: string };
  }>;
}

export default function AdminCustomerDetailPage() {
  const params = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [notes, setNotes] = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  const load = async () => {
    const res = await fetch(`/api/admin/customers/${params.id}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const json = await res.json();
      setCustomer(json.customer);
      setNotes(json.customer?.profile?.notes || "");
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const saveNotes = async () => {
    await fetch(`/api/admin/customers/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes }),
    });
    setSavedMsg("Customer notes updated.");
  };

  return (
    <AdminShell title={customer ? customer.name : "Customer Profile"}>
      {!customer ? (
        <p className="text-sm text-[#6B635B]">Loading customer profile...</p>
      ) : (
        <div className="space-y-6">
          {savedMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
              {savedMsg}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-2 text-xs">
              <h2 className="font-serif text-xl font-semibold">Profile Summary</h2>
              <p className="text-sm font-semibold">{customer.name}</p>
              <p>{customer.email}</p>
              <p>{customer.phone || "No mobile number"}</p>
              <p className="text-[#6B635B]">
                Joined: {new Date(customer.createdAt).toLocaleDateString("en-IN")}
              </p>
              <p>
                Marketing: {customer.profile?.marketingOptIn ? "Opted-in" : "No"} •
                WhatsApp: {customer.profile?.whatsappOptIn ? "Opted-in" : "No"}
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-2 text-xs">
              <h2 className="font-serif text-xl font-semibold">Saved Addresses</h2>
              {customer.addresses.map((a) => (
                <div
                  key={a.id}
                  className="p-2.5 rounded-xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)]"
                >
                  <p className="font-semibold">{a.label || "Address"}</p>
                  <p>
                    {a.houseNumber}, {a.street}, {a.city}, {a.state} - {a.pincode}
                  </p>
                </div>
              ))}
              {customer.addresses.length === 0 && (
                <p className="text-[#6B635B]">No saved addresses.</p>
              )}
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-3 text-xs">
              <h2 className="font-serif text-xl font-semibold">Admin CRM Notes</h2>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="VIP sizing preference, fabric notes..."
                className="w-full p-3 rounded-xl border border-[var(--ll-beige)]"
              />
              <button
                type="button"
                onClick={saveNotes}
                className="h-9 px-4 rounded-full bg-[var(--ll-charcoal)] text-white font-medium"
              >
                Save Notes
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
            <h2 className="font-serif text-xl font-semibold">
              Order History ({customer.orders.length})
            </h2>
            <div className="divide-y divide-[var(--ll-beige)] text-xs">
              {customer.orders.map((o) => (
                <div key={o.id} className="py-3 flex justify-between items-center">
                  <div>
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="font-semibold underline"
                    >
                      {o.orderNumber}
                    </Link>
                    <p className="text-[#6B635B]">
                      {new Date(o.createdAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatINR(o.totalAmount)}</p>
                    <span>{ORDER_STATUS_LABELS[o.status] || o.status}</span>
                  </div>
                </div>
              ))}
              {customer.orders.length === 0 && (
                <p className="text-[#6B635B]">No orders placed yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
