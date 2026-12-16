"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Package, Truck, CheckCircle2 } from "lucide-react";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { formatINR, ORDER_STATUS_LABELS } from "@/lib/format";

interface TrackedOrder {
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number;
  estimatedDelivery: string | null;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    sizeName: string;
    colourName: string;
    quantity: number;
    totalPrice: number;
  }>;
  shipments: Array<{
    courierName: string | null;
    trackingNumber: string | null;
    trackingUrl: string | null;
    status: string;
  }>;
}

function TrackOrderContent() {
  const sp = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(sp.get("orderNumber") || "");
  const [contact, setContact] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const placed = sp.get("placed") === "1";

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setOrder(null);
    try {
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(
          orderNumber
        )}&contact=${encodeURIComponent(contact)}`
      );
      const json = await res.json();
      if (!res.ok) setError(json.error || "Order not found");
      else setOrder(json.order);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <StoreHeader
        brandName="AVIXO"
        announcementText="Track your parcel across India"
        categories={[]}
      />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 pb-24 md:pb-12 space-y-6">
        {placed && (
          <div className="p-5 rounded-2xl bg-[var(--ll-sage)]/25 border border-[var(--ll-sage)] flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#4B6341] shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold">Thank you! Your order is placed.</p>
              <p className="text-xs text-[#5E5750] mt-0.5">
                Order reference: <strong>{sp.get("orderNumber")}</strong>. Enter
                your email or phone below to view live tracking anytime.
              </p>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold">
            Track Your Order
          </h1>
          <p className="text-sm text-[#6B635B]">
            Enter your order number and the email or mobile number used during checkout.
          </p>
        </div>

        <form
          onSubmit={handleTrack}
          className="bg-[var(--ll-ivory)] rounded-3xl p-6 border border-[var(--ll-beige)] grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="Order # (e.g. LL-261127-1234)"
            className="h-12 px-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
          />
          <input
            type="text"
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Email or 10-digit Mobile"
            className="h-12 px-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="h-12 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium"
          >
            {loading ? "Locating..." : "Track Order"}
          </button>
        </form>

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs">
            {error}
          </div>
        )}

        {order && (
          <div className="rounded-3xl border border-[var(--ll-beige)] p-6 space-y-5 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ll-beige)] pb-4">
              <div>
                <p className="text-xs text-[#7A6A5C]">Order Number</p>
                <p className="font-serif text-2xl font-semibold">
                  {order.orderNumber}
                </p>
              </div>
              <span className="px-4 py-1.5 rounded-full bg-[var(--ll-ivory)] border border-[var(--ll-beige)] text-xs font-semibold">
                {ORDER_STATUS_LABELS[order.status] || order.status}
              </span>
            </div>

            {order.shipments.length > 0 && (
              <div className="p-4 rounded-2xl bg-[var(--ll-ivory)] flex items-start gap-3 text-xs">
                <Truck className="w-4 h-4 mt-0.5 text-[#6D7B64]" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    {order.shipments[0].courierName || "Dispatch Team"} —{" "}
                    {order.shipments[0].status}
                  </p>
                  {order.shipments[0].trackingNumber && (
                    <p>AWB / Tracking: {order.shipments[0].trackingNumber}</p>
                  )}
                  {order.shipments[0].trackingUrl && (
                    <a
                      href={order.shipments[0].trackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline font-medium"
                    >
                      Open Live Courier Tracking
                    </a>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7A6A5C]">
                Items in Parcel
              </p>
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between text-sm py-2 border-b border-[var(--ll-beige)]/50"
                >
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#7A6A5C]" />
                    <span>
                      {item.productName} ({item.colourName}, {item.sizeName}) ×{" "}
                      {item.quantity}
                    </span>
                  </div>
                  <span className="font-medium">{formatINR(item.totalPrice)}</span>
                </div>
              ))}
              <div className="flex justify-between font-semibold pt-2">
                <span>Total Amount</span>
                <span>{formatINR(order.totalAmount)}</span>
              </div>
            </div>
          </div>
        )}

        <p className="text-xs text-[#6B635B]">
          Have an account?{" "}
          <Link href="/account/orders" className="underline font-medium">
            View all orders in My Account
          </Link>
        </p>
      </main>
      <MobileBottomNav />
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <TrackOrderContent />
    </Suspense>
  );
}
