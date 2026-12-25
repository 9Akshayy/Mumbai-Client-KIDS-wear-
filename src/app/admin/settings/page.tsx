"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";

interface StoreSettingsForm {
  brandName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  sageColor: string;
  textColor: string;
  announcementText: string;
  announcementEnabled: boolean;
  contactEmail: string;
  contactPhone: string;
  storeAddress: string;
  shippingCharge: number;
  freeShippingThreshold: number;
  codEnabled: boolean;
  codFee: number;
  defaultTaxRate: number;
  returnPolicyDays: number;
  seoTitle: string;
  seoDescription: string;
  googleAnalyticsId: string;
  metaPixelId: string;
  aboutContent: string;
  homepageSections: Record<string, boolean>;
}

export default function AdminSettingsPage() {
  const [form, setForm] = useState<StoreSettingsForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.settings) {
          setForm({
            ...d.settings,
            logoUrl: d.settings.logoUrl || "",
            faviconUrl: d.settings.faviconUrl || "",
            googleAnalyticsId: d.settings.googleAnalyticsId || "",
            metaPixelId: d.settings.metaPixelId || "",
            aboutContent: d.settings.aboutContent || "",
            homepageSections: d.settings.homepageSections || {},
          });
        }
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setSavedMsg("");
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) setSavedMsg("Store settings saved and live on storefront.");
  };

  return (
    <AdminShell title="Store & Brand Settings">
      {!form ? (
        <p className="text-sm text-[#6B635B]">Loading settings...</p>
      ) : (
        <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
          {savedMsg && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
              {savedMsg}
            </div>
          )}

          {/* Brand & Theme */}
          <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
            <h2 className="font-serif text-xl font-semibold">
              Brand Identity & Colours
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Brand Name</label>
                <input
                  type="text"
                  value={form.brandName}
                  onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                  className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Tagline</label>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Logo URL (optional)</label>
                <input
                  type="text"
                  value={form.logoUrl}
                  onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                  className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Favicon URL</label>
                <input
                  type="text"
                  value={form.faviconUrl}
                  onChange={(e) => setForm({ ...form, faviconUrl: e.target.value })}
                  className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
              {[
                { key: "primaryColor", label: "Primary Ivory" },
                { key: "secondaryColor", label: "Soft Beige" },
                { key: "accentColor", label: "Muted Peach" },
                { key: "sageColor", label: "Sage Green" },
                { key: "textColor", label: "Charcoal Text" },
              ].map((c) => (
                <div key={c.key}>
                  <label className="block text-[11px] font-medium mb-1">
                    {c.label}
                  </label>
                  <input
                    type="color"
                    value={String(form[c.key as keyof StoreSettingsForm])}
                    onChange={(e) =>
                      setForm({ ...form, [c.key]: e.target.value })
                    }
                    className="w-full h-10 rounded-lg border border-[var(--ll-beige)] cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Announcement & Homepage Sections */}
          <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
            <h2 className="font-serif text-xl font-semibold">
              Announcement Bar & Homepage Sections
            </h2>
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={form.announcementEnabled}
                onChange={(e) =>
                  setForm({ ...form, announcementEnabled: e.target.checked })
                }
              />
              <input
                type="text"
                value={form.announcementText}
                onChange={(e) =>
                  setForm({ ...form, announcementText: e.target.value })
                }
                className="flex-1 h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
            </div>

            <div className="space-y-1.5 pt-2">
              <label className="block text-xs font-medium">
                Our Story / About Us Text (Displayed on Homepage &amp; About Page)
              </label>
              <textarea
                rows={4}
                value={form.aboutContent}
                onChange={(e) =>
                  setForm({ ...form, aboutContent: e.target.value })
                }
                placeholder="Write your brand story here. Leave blank to display the default AVIXO craftsmanship story."
                className="w-full p-3.5 rounded-xl border border-[var(--ll-beige)] text-sm leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
              {Object.keys(form.homepageSections).map((key) => (
                <label
                  key={key}
                  className="flex items-center gap-2 text-xs font-medium capitalize"
                >
                  <input
                    type="checkbox"
                    checked={form.homepageSections[key] !== false}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        homepageSections: {
                          ...form.homepageSections,
                          [key]: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>{key.replace(/([A-Z])/g, " $1")}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Shipping, Tax & Payments */}
          <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
            <h2 className="font-serif text-xl font-semibold">
              Shipping, Tax & Payments (INR)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Shipping Fee (₹)</label>
                <input
                  type="number"
                  value={form.shippingCharge}
                  onChange={(e) =>
                    setForm({ ...form, shippingCharge: Number(e.target.value) })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Free Shipping Above (₹)
                </label>
                <input
                  type="number"
                  value={form.freeShippingThreshold}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      freeShippingThreshold: Number(e.target.value),
                    })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">COD Fee (₹)</label>
                <input
                  type="number"
                  value={form.codFee}
                  onChange={(e) =>
                    setForm({ ...form, codFee: Number(e.target.value) })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Default GST (%)</label>
                <input
                  type="number"
                  value={form.defaultTaxRate}
                  onChange={(e) =>
                    setForm({ ...form, defaultTaxRate: Number(e.target.value) })
                  }
                  className="w-full h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.codEnabled}
                onChange={(e) =>
                  setForm({ ...form, codEnabled: e.target.checked })
                }
              />
              <span>Enable Cash on Delivery (COD)</span>
            </label>
          </div>

          {/* Contact & SEO */}
          <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
            <h2 className="font-serif text-xl font-semibold">
              Contact, SEO & Analytics
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="email"
                value={form.contactEmail}
                onChange={(e) =>
                  setForm({ ...form, contactEmail: e.target.value })
                }
                placeholder="Support Email"
                className="h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
              <input
                type="text"
                value={form.contactPhone}
                onChange={(e) =>
                  setForm({ ...form, contactPhone: e.target.value })
                }
                placeholder="Support Phone"
                className="h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
              <input
                type="text"
                value={form.storeAddress}
                onChange={(e) =>
                  setForm({ ...form, storeAddress: e.target.value })
                }
                placeholder="Store Address"
                className="sm:col-span-2 h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
              <input
                type="text"
                value={form.seoTitle}
                onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                placeholder="Default SEO Title"
                className="sm:col-span-2 h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
              <textarea
                rows={2}
                value={form.seoDescription}
                onChange={(e) =>
                  setForm({ ...form, seoDescription: e.target.value })
                }
                placeholder="Default SEO Description"
                className="sm:col-span-2 p-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
              <input
                type="text"
                value={form.googleAnalyticsId}
                onChange={(e) =>
                  setForm({ ...form, googleAnalyticsId: e.target.value })
                }
                placeholder="Google Analytics Measurement ID (G-XXXX)"
                className="h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
              <input
                type="text"
                value={form.metaPixelId}
                onChange={(e) =>
                  setForm({ ...form, metaPixelId: e.target.value })
                }
                placeholder="Meta Pixel ID"
                className="h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="h-12 px-8 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium"
          >
            {saving ? "Saving..." : "Save Store Settings"}
          </button>
        </form>
      )}
    </AdminShell>
  );
}
