"use client";

import React, { useEffect, useState } from "react";
import { Trash2, Plus } from "lucide-react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/components/providers/StoreProvider";

interface AddressRow {
  id: string;
  label: string | null;
  fullName: string;
  phone: string;
  houseNumber: string;
  street: string;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export default function AccountAddressesPage() {
  const { showToast } = useStore();
  const [addresses, setAddresses] = useState<AddressRow[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [label, setLabel] = useState("Home");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [houseNumber, setHouseNumber] = useState("");
  const [street, setStreet] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");

  const load = async () => {
    const res = await fetch("/api/account/addresses", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setAddresses(json.addresses || []);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label,
        fullName,
        phone,
        houseNumber,
        street,
        landmark,
        city,
        state,
        pincode,
        isDefault: addresses.length === 0,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || "Could not save address");
    } else {
      showToast("Address saved");
      setShowForm(false);
      setHouseNumber("");
      setStreet("");
      setLandmark("");
      setCity("");
      setState("");
      setPincode("");
      await load();
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/account/addresses?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await load();
    showToast("Address removed");
  };

  return (
    <AccountShell title="Saved Addresses">
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="h-11 px-5 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? "Cancel" : "Add New Address"}</span>
        </button>

        {showForm && (
          <form
            onSubmit={handleAdd}
            className="p-6 rounded-2xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            <input
              type="text"
              placeholder="Label (Home / Office)"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="h-11 px-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
            />
            <input
              type="text"
              required
              placeholder="Full Name *"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-11 px-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
            />
            <input
              type="tel"
              required
              placeholder="10-digit Mobile *"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-11 px-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
            />
            <input
              type="text"
              required
              maxLength={6}
              placeholder="6-digit PIN Code *"
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
              className="h-11 px-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
            />
            <input
              type="text"
              required
              placeholder="House / Flat No. *"
              value={houseNumber}
              onChange={(e) => setHouseNumber(e.target.value)}
              className="h-11 px-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
            />
            <input
              type="text"
              required
              placeholder="Street & Locality *"
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              className="h-11 px-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
            />
            <input
              type="text"
              required
              placeholder="City *"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="h-11 px-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
            />
            <input
              type="text"
              required
              placeholder="State *"
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="h-11 px-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
            />
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="h-11 px-6 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
              >
                Save Address
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {addresses.map((a) => (
            <div
              key={a.id}
              className="p-5 rounded-2xl border border-[var(--ll-beige)] flex justify-between gap-3"
            >
              <div className="text-sm space-y-1">
                <p className="font-semibold">
                  {a.label || "Home"}{" "}
                  {a.isDefault && (
                    <span className="ml-2 px-2 py-0.5 rounded-full bg-[var(--ll-ivory)] text-[10px] border border-[var(--ll-beige)]">
                      Default
                    </span>
                  )}
                </p>
                <p>{a.fullName}</p>
                <p className="text-xs text-[#6B635B]">
                  {a.houseNumber}, {a.street}
                </p>
                <p className="text-xs text-[#6B635B]">
                  {a.city}, {a.state} — {a.pincode}
                </p>
                <p className="text-xs text-[#6B635B]">{a.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(a.id)}
                className="p-2 text-[#8E8377] hover:text-red-600 h-fit"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </AccountShell>
  );
}
