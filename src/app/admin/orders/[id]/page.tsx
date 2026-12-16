"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { FileDown, Truck } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatINR, ORDER_STATUS_LABELS } from "@/lib/format";

interface AdminOrderDetail {
  id: string;
  orderNumber: string;
  customerName: string;
  guestEmail: string | null;
  guestPhone: string | null;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  couponCode: string | null;
  couponDiscount: number;
  shippingCharge: number;
  codFee: number;
  taxAmount: number;
  totalAmount: number;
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
  user: { name: string; email: string; phone: string | null } | null;
  items: Array<{
    id: string;
    productName: string;
    sku: string;
    sizeName: string;
    colourName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }>;
  shipments: Array<{
    id: string;
    provider: string;
    courierName: string | null;
    trackingNumber: string | null;
    trackingUrl: string | null;
    labelUrl: string | null;
    shiprocketShipmentId: string | null;
    status: string;
  }>;
}

export default function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [courierName, setCourierName] = useState("Bluedart Air");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [msg, setMsg] = useState("");

  const load = async () => {
    const res = await fetch(`/api/admin/orders/${params.id}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const json = await res.json();
      setOrder(json.order);
      setStatus(json.order.status);
      setPaymentStatus(json.order.paymentStatus);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const updateOrderStatus = async () => {
    const res = await fetch(`/api/admin/orders/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setMsg("Order status updated");
      await load();
    }
  };

  const updatePaymentStatus = async () => {
    const res = await fetch(`/api/admin/orders/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_PAYMENT_STATUS",
        paymentStatus,
      }),
    });
    if (res.ok) {
      setMsg(`Payment status updated to ${paymentStatus}`);
      await load();
    }
  };

  const createShipment = async (provider: "MANUAL" | "SHIPROCKET") => {
    const res = await fetch(`/api/admin/orders/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_SHIPMENT",
        provider,
        courierName,
        trackingNumber,
        trackingUrl,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Shipment creation failed");
    } else {
      setMsg("Shipment created and customer notified");
      await load();
    }
  };

  const generateShiprocketLabel = async () => {
    const res = await fetch(`/api/admin/orders/${params.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "GENERATE_SHIPROCKET_LABEL" }),
    });
    const json = await res.json();
    if (!res.ok) alert(json.error || "Could not generate Shiprocket label");
    else {
      setMsg("Shiprocket AWB & Label generated");
      await load();
    }
  };

  return (
    <AdminShell
      title={order ? `Order ${order.orderNumber}` : "Order Details"}
      actions={
        order && (
          <div className="flex flex-wrap gap-2">
            <a
              href={`/api/admin/orders/${order.id}/invoice`}
              className="h-10 px-4 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium inline-flex items-center gap-1.5"
            >
              <FileDown className="w-4 h-4" />
              <span>Download PDF Invoice</span>
            </a>
            <a
              href={`/api/admin/orders/${order.id}/label`}
              className="h-10 px-4 rounded-full border border-[var(--ll-charcoal)] bg-white text-xs font-medium inline-flex items-center gap-1.5"
            >
              <FileDown className="w-4 h-4" />
              <span>Shipping Label PDF</span>
            </a>
          </div>
        )
      }
    >
      {!order ? (
        <p className="text-sm text-[#6B635B]">Loading order...</p>
      ) : (
        <div className="space-y-6">
          {msg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
              {msg}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-white rounded-2xl border border-[var(--ll-beige)] overflow-hidden">
                <div className="p-5 bg-[var(--ll-ivory)] border-b border-[var(--ll-beige)] flex justify-between text-xs font-semibold uppercase">
                  <span>Purchased Items</span>
                  <span>GST Tax Invoice Summary</span>
                </div>
                <div className="divide-y divide-[var(--ll-beige)]">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 flex justify-between items-center text-sm"
                    >
                      <div>
                        <p className="font-medium">{item.productName}</p>
                        <p className="text-xs text-[#6B635B]">
                          {item.colourName} • {item.sizeName} • SKU: {item.sku} •{" "}
                          {formatINR(item.unitPrice)} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-semibold">
                        {formatINR(item.totalPrice)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="p-5 bg-[var(--ll-ivory)]/50 border-t border-[var(--ll-beige)] space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>{formatINR(order.subtotal)}</span>
                  </div>
                  {order.couponDiscount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Coupon ({order.couponCode})</span>
                      <span>-{formatINR(order.couponDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>{formatINR(order.shippingCharge)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-[#6B635B]">
                    <span>GST Included</span>
                    <span>{formatINR(order.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-base pt-2 border-t border-[var(--ll-beige)]">
                    <span>Grand Total</span>
                    <span>{formatINR(order.totalAmount)}</span>
                  </div>
                </div>
              </div>

              {/* Shipping & Shiprocket Label Generation */}
              <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
                <div className="flex items-center gap-2 font-serif text-xl font-semibold">
                  <Truck className="w-5 h-5" />
                  <span>Shipping, AWB & Label Generation</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    placeholder="Courier Partner"
                    className="h-10 px-3 rounded-xl border border-[var(--ll-beige)] text-xs"
                  />
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="AWB / Tracking Number"
                    className="h-10 px-3 rounded-xl border border-[var(--ll-beige)] text-xs"
                  />
                  <input
                    type="url"
                    value={trackingUrl}
                    onChange={(e) => setTrackingUrl(e.target.value)}
                    placeholder="Tracking URL (optional)"
                    className="h-10 px-3 rounded-xl border border-[var(--ll-beige)] text-xs"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => createShipment("MANUAL")}
                    className="h-10 px-5 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
                  >
                    Save AWB & Mark Shipped
                  </button>
                  <button
                    type="button"
                    onClick={() => createShipment("SHIPROCKET")}
                    className="h-10 px-5 rounded-full border border-[var(--ll-charcoal)] text-xs font-medium"
                  >
                    Create Shiprocket Order
                  </button>
                  {order.shipments.some((s) => s.shiprocketShipmentId) && (
                    <button
                      type="button"
                      onClick={generateShiprocketLabel}
                      className="h-10 px-5 rounded-full bg-[var(--ll-peach)] text-xs font-semibold"
                    >
                      Generate Shiprocket AWB & Label
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 space-y-6">
              <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
                <h2 className="font-serif text-xl font-semibold">Order Status</h2>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
                >
                  {Object.entries(ORDER_STATUS_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={updateOrderStatus}
                  className="w-full h-11 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
                >
                  Update Order Status
                </button>

                <div className="pt-4 border-t border-[var(--ll-beige)] space-y-2">
                  <h3 className="font-serif text-lg font-semibold">
                    Payment Status Management
                  </h3>
                  <p className="text-xs text-[#6B635B]">
                    Method: {order.paymentMethod}
                  </p>
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[var(--ll-beige)] text-xs"
                  >
                    {[
                      "PENDING",
                      "AUTHORIZED",
                      "CAPTURED",
                      "FAILED",
                      "COD_PENDING",
                      "COD_COLLECTED",
                      "REFUNDED",
                      "PARTIALLY_REFUNDED",
                    ].map((ps) => (
                      <option key={ps} value={ps}>
                        {ps}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={updatePaymentStatus}
                    className="w-full h-10 rounded-full border border-[var(--ll-charcoal)] text-xs font-medium"
                  >
                    Save Payment Status
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-2 text-xs">
                <h3 className="font-serif text-lg font-semibold">Customer & Address</h3>
                <p className="font-semibold text-sm">{order.customerName}</p>
                <p>{order.user?.email || order.guestEmail}</p>
                <p>{order.user?.phone || order.guestPhone || order.shippingAddress.phone}</p>
                <div className="pt-2 border-t border-[var(--ll-beige)]">
                  <p>
                    {order.shippingAddress.houseNumber}, {order.shippingAddress.street}
                  </p>
                  <p>
                    {order.shippingAddress.city}, {order.shippingAddress.state} —{" "}
                    {order.shippingAddress.pincode}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
