"use client";

import React, { useEffect, useState } from "react";
import { AccountShell } from "@/components/account/AccountShell";
import { useStore } from "@/components/providers/StoreProvider";

export default function AccountProfilePage() {
  const { showToast, refreshAll } = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [whatsappOptIn, setWhatsappOptIn] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/account/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) {
          setName(d.user.name || "");
          setEmail(d.user.email || "");
          setPhone(d.user.phone || "");
          setMarketingOptIn(Boolean(d.user.profile?.marketingOptIn));
          setWhatsappOptIn(Boolean(d.user.profile?.whatsappOptIn));
        }
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/account/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, marketingOptIn, whatsappOptIn }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      showToast(json.error || "Failed to update profile");
    } else {
      await refreshAll();
      showToast("Profile updated");
    }
  };

  return (
    <AccountShell title="Profile Settings">
      <form
        onSubmit={handleSave}
        className="max-w-lg p-6 rounded-3xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] space-y-4"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Full Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-12 px-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Email Address</label>
          <input
            type="email"
            disabled
            value={email}
            className="w-full h-12 px-4 rounded-xl bg-neutral-100 border border-[var(--ll-beige)] text-sm text-[#6B635B]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Mobile Number</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full h-12 px-4 rounded-xl bg-white border border-[var(--ll-beige)] text-sm"
          />
        </div>

        <div className="space-y-2 pt-2">
          <label className="flex items-center gap-2.5 text-xs">
            <input
              type="checkbox"
              checked={marketingOptIn}
              onChange={(e) => setMarketingOptIn(e.target.checked)}
              className="w-4 h-4 accent-[var(--ll-charcoal)]"
            />
            <span>Receive seasonal lookbooks & early-access emails</span>
          </label>
          <label className="flex items-center gap-2.5 text-xs">
            <input
              type="checkbox"
              checked={whatsappOptIn}
              onChange={(e) => setWhatsappOptIn(e.target.checked)}
              className="w-4 h-4 accent-[var(--ll-charcoal)]"
            />
            <span>Opt-in to WhatsApp order & dispatch notifications</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-12 px-8 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>
    </AccountShell>
  );
}
