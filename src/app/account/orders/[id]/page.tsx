"use client";

import React, { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Truck, RotateCcw, Printer } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { formatINR, ORDER_STATUS_LABELS } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";

interface OrderDetailData {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  productDiscount: number;
  couponCode: string | null;
  couponDiscount: number;
  shippingCharge: number;
  codFee: number;
  taxAmount: number;
  totalAmount: number;
  estimatedDelivery: string | null;
  createdAt: string;
  shippingAddress: {
    fullName: string;
    phone: string;
    houseNumber: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
  items: Array<{
    id: string;
    productName: string;
    productSlug: string;
    sku: string;
    sizeName: string;
    colourName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }>;
  shipments: Array<{
    id: string;
    courierName: string | null;
    trackingNumber: string | null;
    trackingUrl: string | null;
    status: string;
  }>;
  returnRequests: Array<{
    id: string;
    reason: string;
    status: string;
    createdAt: string;
  }>;
}

export default function AccountOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const sp = useSearchParams();
  const { showToast } = useStore();
  const [order, setOrder] = useState<OrderDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [returnOpen, setReturnOpen] = useState(false);
  const [reason, setReason] = useState("Size exchange needed");
  const [details, setDetails] = useState("");
  const [submittingReturn, setSubmittingReturn] = useState(false);

  const loadOrder = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/account/orders/${params.id}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setOrder(json.order);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void loadOrder();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setSubmittingReturn(true);
    try {
      const res = await fetch("/api/account/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, reason, details }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Unable to submit return request");
      } else {
        showToast("Return request submitted");
        setReturnOpen(false);
        await loadOrder();
      }
    } finally {
      setSubmittingReturn(false);
    }
  };

  return (
    <AccountShell title={order ? `Order ${order.orderNumber}` : "Order Details"}>
      {loading ? (
        <p className="text-sm text-[#6B635B]">Loading order details...</p>
      ) : !order ? (
        <p className="text-sm text-red-600">Order not found.</p>
      ) : (
        <div className="space-y-6">
          {sp.get("placed") === "1" && (
            <div className="p-5 rounded-2xl bg-[var(--ll-sage)]/25 border border-[var(--ll-sage)] flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#4B6341] shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold">Thank you for your order!</p>
                <p className="text-xs text-[#5E5750]">
                  We’ve recorded your order <strong>{order.orderNumber}</strong> and
                  will update tracking as soon as it dispatches.
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 p-5 rounded-2xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)]">
            <div className="space-y-1">
              <p className="text-xs text-[#7A6A5C]">Current Status</p>
              <p className="font-serif text-2xl font-semibold">
                {ORDER_STATUS_LABELS[order.status] || order.status}
              </p>
              <p className="text-xs text-[#6B635B]">
                Payment: {order.paymentMethod} ({order.paymentStatus})
              </p>
            </div>
            <div className="flex flex-wrap gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="h-10 px-4 rounded-full border border-[var(--ll-charcoal)] text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print GST Invoice</span>
              </button>
              {["DELIVERED", "CONFIRMED", "SHIPPED"].includes(order.status) &&
                order.returnRequests.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setReturnOpen((prev) => !prev)}
                    className="h-10 px-4 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Request Return</span>
                  </button>
                )}
            </div>
          </div>

          {returnOpen && (
            <form
              onSubmit={handleReturnSubmit}
              className="p-5 rounded-2xl border border-[var(--ll-beige)] bg-white space-y-3"
            >
              <h3 className="font-serif text-xl font-semibold">
                Submit Return / Exchange Request
              </h3>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
              >
                <option value="Size exchange needed">Size exchange needed</option>
                <option value="Fit did not suit">Fit did not suit</option>
                <option value="Received damaged or defective item">
                  Received damaged or defective item
                </option>
                <option value="Other">Other</option>
              </select>
              <textarea
                rows={2}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Additional details (optional)"
                className="w-full p-3 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
              <button
                type="submit"
                disabled={submittingReturn}
                className="h-10 px-6 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
              >
                {submittingReturn ? "Submitting..." : "Submit Request"}
              </button>
            </form>
          )}

          {order.shipments.length > 0 && (
            <div className="p-5 rounded-2xl border border-[var(--ll-beige)] space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#7A6A5C]">
                <Truck className="w-4 h-4" />
                <span>Shipment & Tracking</span>
              </div>
              {order.shipments.map((s) => (
                <div key={s.id} className="text-sm space-y-1">
                  <p>
                    <strong>Courier:</strong> {s.courierName || "Standard Dispatch"} •{" "}
                    <strong>Status:</strong> {s.status}
                  </p>
                  {s.trackingNumber && (
                    <p>
                      <strong>Tracking / AWB:</strong> {s.trackingNumber}
                    </p>
                  )}
                  {s.trackingUrl && (
                    <a
                      href={s.trackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs underline font-medium"
                    >
                      Track on Courier Portal
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Items & Pricing */}
          <div className="rounded-2xl border border-[var(--ll-beige)] overflow-hidden">
            <div className="p-5 border-b border-[var(--ll-beige)] bg-[var(--ll-ivory)]">
              <h3 className="font-semibold text-sm">Items & GST Breakdown</h3>
            </div>
            <div className="divide-y divide-[var(--ll-beige)]">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <Link
                      href={`/product/${item.productSlug}`}
                      className="font-medium hover:underline"
                    >
                      {item.productName}
                    </Link>
                    <p className="text-xs text-[#6B635B]">
                      {item.colourName} • {item.sizeName} • SKU: {item.sku} • Qty:{" "}
                      {item.quantity}
                    </p>
                  </div>
                  <span className="font-semibold">{formatINR(item.totalPrice)}</span>
                </div>
              ))}
            </div>
            <div className="p-5 bg-[var(--ll-ivory)]/50 border-t border-[var(--ll-beige)] space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              {order.couponDiscount > 0 && (
                <div className="flex justify-between text-[#4B6341]">
                  <span>Coupon ({order.couponCode})</span>
                  <span>-{formatINR(order.couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>
                  {order.shippingCharge === 0 ? "FREE" : formatINR(order.shippingCharge)}
                </span>
              </div>
              {order.codFee > 0 && (
                <div className="flex justify-between">
                  <span>COD Fee</span>
                  <span>{formatINR(order.codFee)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-[#6B635B]">
                <span>GST (Included)</span>
                <span>{formatINR(order.taxAmount)}</span>
              </div>
              <div className="flex justify-between font-semibold text-base pt-2 border-t border-[var(--ll-beige)]">
                <span>Total Paid / Payable</span>
                <span>{formatINR(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-[var(--ll-beige)] text-sm space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#7A6A5C]">
              Delivery Address
            </p>
            <p className="font-medium">{order.shippingAddress.fullName}</p>
            <p className="text-[#5E5750]">
              {order.shippingAddress.houseNumber}, {order.shippingAddress.street}
            </p>
            <p className="text-[#5E5750]">
              {order.shippingAddress.city}, {order.shippingAddress.state} —{" "}
              {order.shippingAddress.pincode}
            </p>
            <p className="text-[#5E5750]">{order.shippingAddress.phone}</p>
          </div>
        </div>
      )}
    </AccountShell>
  );
}
