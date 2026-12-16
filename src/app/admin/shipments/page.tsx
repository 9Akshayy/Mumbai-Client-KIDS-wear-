"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { FileDown, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";

interface ShipmentRow {
  id: string;
  orderId: string;
  provider: string;
  courierName: string | null;
  trackingNumber: string | null;
  awbCode: string | null;
  labelUrl: string | null;
  status: string;
  order: { id: string; orderNumber: string; customerName: string };
}

interface CourierRow {
  id: string;
  name: string;
  code: string;
  trackingBaseUrl: string | null;
  baseRate: number;
  isPreferred: boolean;
  isActive: boolean;
}

export default function AdminShipmentsPage() {
  const [shipments, setShipments] = useState<ShipmentRow[]>([]);
  const [couriers, setCouriers] = useState<CourierRow[]>([]);
  const [cName, setCName] = useState("");
  const [cCode, setCCode] = useState("");
  const [cRate, setCRate] = useState("99");
  const [cUrl, setCUrl] = useState("");

  // Shipping charges config
  const [shippingCharge, setShippingCharge] = useState(99);
  const [expressShippingCharge, setExpressShippingCharge] = useState(149);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(1999);
  const [codFee, setCodFee] = useState(49);
  const [savedNotice, setSavedNotice] = useState("");

  const load = async () => {
    const [sRes, cRes, stRes] = await Promise.all([
      fetch("/api/admin/shipments", { cache: "no-store" }),
      fetch("/api/admin/couriers", { cache: "no-store" }),
      fetch("/api/admin/settings", { cache: "no-store" }),
    ]);
    if (sRes.ok) {
      const sj = await sRes.json();
      setShipments(sj.shipments || []);
    }
    if (cRes.ok) {
      const cj = await cRes.json();
      setCouriers(cj.couriers || []);
    }
    if (stRes.ok) {
      const stj = await stRes.json();
      if (stj.settings) {
        setShippingCharge(stj.settings.shippingCharge ?? 99);
        setExpressShippingCharge(stj.settings.expressShippingCharge ?? 149);
        setFreeShippingThreshold(stj.settings.freeShippingThreshold ?? 1999);
        setCodFee(stj.settings.codFee ?? 49);
      }
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const advanceStatus = async (id: string, status: string) => {
    await fetch("/api/admin/shipments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await load();
  };

  const addCourier = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/couriers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: cName,
        code: cCode,
        baseRate: Number(cRate || 99),
        trackingBaseUrl: cUrl || null,
        isPreferred: couriers.length === 0,
      }),
    });
    if (res.ok) {
      setCName("");
      setCCode("");
      setCUrl("");
      await load();
    }
  };

  const togglePreferred = async (c: CourierRow) => {
    await fetch("/api/admin/couriers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id, isPreferred: !c.isPreferred }),
    });
    await load();
  };

  const deleteCourier = async (id: string) => {
    await fetch(`/api/admin/couriers?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await load();
  };

  const saveShippingCharges = async (e: React.FormEvent) => {
    e.preventDefault();
    const sRes = await fetch("/api/admin/settings", { cache: "no-store" });
    const sJson = await sRes.json();
    const existing = sJson.settings || {};
    await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...existing,
        shippingCharge,
        expressShippingCharge,
        freeShippingThreshold,
        codFee,
      }),
    });
    setSavedNotice("Shipping charges updated.");
  };

  return (
    <AdminShell title="Shipping, Shiprocket & Courier Management">
      <div className="space-y-8">
        {savedNotice && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
            {savedNotice}
          </div>
        )}

        {/* Active Shipments & Labels */}
        <div className="bg-white rounded-2xl border border-[var(--ll-beige)] overflow-x-auto">
          <div className="p-5 border-b border-[var(--ll-beige)] bg-[var(--ll-ivory)]">
            <h2 className="font-serif text-xl font-semibold">
              Shipments, AWB & Label Downloads
            </h2>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--ll-ivory)]/60 border-b border-[var(--ll-beige)] text-[#7A6A5C] uppercase">
              <tr>
                <th className="p-4">Order #</th>
                <th className="p-4">Provider</th>
                <th className="p-4">Courier & AWB</th>
                <th className="p-4">Status</th>
                <th className="p-4">Label</th>
                <th className="p-4">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ll-beige)]">
              {shipments.map((s) => (
                <tr key={s.id}>
                  <td className="p-4 font-semibold">
                    <Link href={`/admin/orders/${s.orderId}`} className="underline">
                      {s.order.orderNumber}
                    </Link>
                    <p className="text-[#6B635B] font-normal">
                      {s.order.customerName}
                    </p>
                  </td>
                  <td className="p-4">{s.provider}</td>
                  <td className="p-4 font-mono">
                    {s.courierName || "Manual"} • {s.awbCode || s.trackingNumber || "Pending"}
                  </td>
                  <td className="p-4 font-medium">{s.status}</td>
                  <td className="p-4">
                    <a
                      href={s.labelUrl || `/api/admin/orders/${s.orderId}/label`}
                      target={s.labelUrl ? "_blank" : undefined}
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[var(--ll-beige)] hover:bg-[var(--ll-ivory)]"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>Label PDF</span>
                    </a>
                  </td>
                  <td className="p-4">
                    <div className="flex flex-wrap gap-1.5">
                      {["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => advanceStatus(s.id, st)}
                          className="px-2.5 py-1 rounded-full border border-[var(--ll-beige)] hover:bg-[var(--ll-ivory)]"
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
              {shipments.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[#6B635B]">
                    No shipments yet. Create shipments from any Order detail page.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Courier Partner Management */}
          <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
            <h2 className="font-serif text-xl font-semibold">
              Courier Partner Management
            </h2>
            <form onSubmit={addCourier} className="grid grid-cols-2 gap-2 text-xs">
              <input
                type="text"
                required
                placeholder="Courier Name (e.g. Delhivery)"
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                className="h-10 px-3 rounded-xl border border-[var(--ll-beige)]"
              />
              <input
                type="text"
                required
                placeholder="Code (e.g. DELHIVERY)"
                value={cCode}
                onChange={(e) => setCCode(e.target.value.toUpperCase())}
                className="h-10 px-3 rounded-xl border border-[var(--ll-beige)] uppercase"
              />
              <input
                type="number"
                placeholder="Base Rate ₹"
                value={cRate}
                onChange={(e) => setCRate(e.target.value)}
                className="h-10 px-3 rounded-xl border border-[var(--ll-beige)]"
              />
              <input
                type="url"
                placeholder="Tracking URL Base"
                value={cUrl}
                onChange={(e) => setCUrl(e.target.value)}
                className="h-10 px-3 rounded-xl border border-[var(--ll-beige)]"
              />
              <button
                type="submit"
                className="col-span-2 h-10 rounded-full bg-[var(--ll-charcoal)] text-white font-medium"
              >
                Add Courier Partner
              </button>
            </form>

            <div className="divide-y divide-[var(--ll-beige)] text-xs">
              {couriers.map((c) => (
                <div key={c.id} className="py-2.5 flex justify-between items-center">
                  <div>
                    <p className="font-semibold">
                      {c.name} ({c.code})
                    </p>
                    <p className="text-[#6B635B]">Base Rate: ₹{c.baseRate}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => togglePreferred(c)}
                      className={`px-2.5 py-1 rounded-full border ${
                        c.isPreferred
                          ? "bg-[var(--ll-sage)]/30 border-[var(--ll-sage)] font-semibold"
                          : "bg-white border-[var(--ll-beige)]"
                      }`}
                    >
                      {c.isPreferred ? "Preferred" : "Set Preferred"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCourier(c.id)}
                      className="p-1.5 text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {couriers.length === 0 && (
                <p className="text-[#6B635B] py-2">
                  No custom courier partners saved yet.
                </p>
              )}
            </div>
          </div>

          {/* Shipping Charges Management */}
          <form
            onSubmit={saveShippingCharges}
            className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4 h-fit"
          >
            <h2 className="font-serif text-xl font-semibold">
              Shipping Charges Management
            </h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Standard Rate (₹)</label>
                <input
                  type="number"
                  value={shippingCharge}
                  onChange={(e) => setShippingCharge(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-[var(--ll-beige)]"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Express Surcharge (₹)</label>
                <input
                  type="number"
                  value={expressShippingCharge}
                  onChange={(e) => setExpressShippingCharge(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-[var(--ll-beige)]"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">
                  Free Shipping Threshold (₹)
                </label>
                <input
                  type="number"
                  value={freeShippingThreshold}
                  onChange={(e) => setFreeShippingThreshold(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-[var(--ll-beige)]"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">COD Fee (₹)</label>
                <input
                  type="number"
                  value={codFee}
                  onChange={(e) => setCodFee(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-[var(--ll-beige)]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="h-10 px-6 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
            >
              Update Shipping Charges
            </button>
          </form>
        </div>
      </div>
    </AdminShell>
  );
}
