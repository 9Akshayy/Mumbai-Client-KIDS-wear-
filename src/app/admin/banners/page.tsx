"use client";

import React, { useEffect, useState } from "react";
import { Trash2, Edit, Upload } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";

interface BannerRow {
  id: string;
  title: string;
  subtitle: string | null;
  badgeText: string | null;
  ctaText: string | null;
  ctaLink: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  placement: string;
  sortOrder: number;
  isActive: boolean;
}

interface ProductFlagRow {
  id: string;
  name: string;
  sku: string;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
}

export default function AdminBannersPage() {
  const [banners, setBanners] = useState<BannerRow[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [ctaText, setCtaText] = useState("Shop Now");
  const [ctaLink, setCtaLink] = useState("/shop");
  const [imageUrl, setImageUrl] = useState("/images/banners/banner-occasion.jpg");
  const [mobileImageUrl, setMobileImageUrl] = useState("");
  const [sortOrder, setSortOrder] = useState("1");
  const [placement, setPlacement] = useState<"HERO" | "PROMO" | "INSTAGRAM">(
    "HERO"
  );

  // Homepage Sections & Website Content
  const [sections, setSections] = useState<Record<string, boolean>>({});
  const [announcementText, setAnnouncementText] = useState("");
  const [announcementEnabled, setAnnouncementEnabled] = useState(true);
  const [tagline, setTagline] = useState("");
  const [aboutContent, setAboutContent] = useState("");
  const [products, setProducts] = useState<ProductFlagRow[]>([]);
  const [savedNotice, setSavedNotice] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploadingTarget, setUploadingTarget] = useState<"desktop" | "mobile" | null>(null);

  const load = async () => {
    const [bRes, sRes, pRes] = await Promise.all([
      fetch("/api/admin/banners", { cache: "no-store" }),
      fetch("/api/admin/settings", { cache: "no-store" }),
      fetch("/api/admin/products", { cache: "no-store" }),
    ]);
    if (bRes.ok) {
      const bj = await bRes.json();
      setBanners(bj.banners || []);
    }
    if (sRes.ok) {
      const sj = await sRes.json();
      if (sj.settings) {
        setSections(sj.settings.homepageSections || {});
        setAnnouncementText(sj.settings.announcementText || "");
        setAnnouncementEnabled(Boolean(sj.settings.announcementEnabled));
        setTagline(sj.settings.tagline || "");
        setAboutContent(sj.settings.aboutContent || "");
      }
    }
    if (pRes.ok) {
      const pj = await pRes.json();
      setProducts(pj.products || []);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const uploadImg = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "desktop" | "mobile"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingTarget(target);
    setUploadError("");
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (res.ok && json.url) {
        if (target === "desktop") setImageUrl(json.url);
        else setMobileImageUrl(json.url);
      } else {
        setUploadError(json.error || "Banner image upload failed.");
      }
    } catch {
      setUploadError("Network error while uploading banner image.");
    } finally {
      e.target.value = "";
      setUploadingTarget(null);
    }
  };

  const resetBannerForm = () => {
    setEditingId(null);
    setTitle("");
    setSubtitle("");
    setCtaText("Shop Now");
    setCtaLink("/shop");
    setImageUrl("/images/banners/banner-occasion.jpg");
    setMobileImageUrl("");
    setSortOrder("1");
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...(editingId ? { id: editingId } : {}),
      title,
      subtitle: subtitle || null,
      ctaText: ctaText || null,
      ctaLink: ctaLink || null,
      imageUrl,
      mobileImageUrl: mobileImageUrl || null,
      placement,
      sortOrder: Number(sortOrder || 1),
      isActive: true,
    };
    const res = await fetch("/api/admin/banners", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      resetBannerForm();
      await load();
    }
  };

  const toggleBanner = async (b: BannerRow) => {
    await fetch("/api/admin/banners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: b.id, isActive: !b.isActive }),
    });
    await load();
  };

  const removeBanner = async (id: string) => {
    await fetch(`/api/admin/banners?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await load();
  };

  const saveHomepageContent = async () => {
    const sRes = await fetch("/api/admin/settings", { cache: "no-store" });
    const sJson = await sRes.json();
    const existing = sJson.settings || {};
    await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...existing,
        announcementText,
        announcementEnabled,
        tagline,
        aboutContent,
        homepageSections: sections,
      }),
    });
    setSavedNotice("Homepage sections & website content saved.");
  };

  const toggleProductFlag = async (
    p: ProductFlagRow,
    field: "isFeatured" | "isNewArrival" | "isBestSeller"
  ) => {
    await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quickToggle: true, [field]: !p[field] }),
    });
    await load();
  };

  return (
    <AdminShell title="Website, Banners & Homepage Manager">
      <div className="space-y-8">
        {savedNotice && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
            {savedNotice}
          </div>
        )}
        {uploadError && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
            {uploadError}
          </div>
        )}

        {/* Desktop & Mobile Banner Manager */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveBanner}
            className="lg:col-span-4 bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-3 h-fit"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold">
                {editingId ? "Edit Banner" : "Add Desktop / Mobile Banner"}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetBannerForm}
                  className="text-xs underline"
                >
                  Cancel
                </button>
              )}
            </div>
            <select
              value={placement}
              onChange={(e) =>
                setPlacement(e.target.value as "HERO" | "PROMO" | "INSTAGRAM")
              }
              className="w-full h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
            >
              <option value="HERO">Hero Carousel Banner</option>
              <option value="PROMO">Promotional Section</option>
              <option value="INSTAGRAM">Instagram Gallery</option>
            </select>
            <input
              type="text"
              required
              placeholder="Banner Heading *"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
            />
            <input
              type="text"
              placeholder="Subtitle / Description"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[var(--ll-beige)] text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Button Text"
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
                className="h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
              <input
                type="text"
                placeholder="Hyperlink (/shop, /boys)"
                value={ctaLink}
                onChange={(e) => setCtaLink(e.target.value)}
                className="h-11 px-3 rounded-xl border border-[var(--ll-beige)] text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-medium">Desktop Banner Image *</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="flex-1 h-10 px-3 rounded-xl border border-[var(--ll-beige)] text-xs"
                />
                <label className="h-10 px-3 rounded-xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] text-xs inline-flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingTarget === "desktop" ? "Uploading..." : "Upload"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => uploadImg(e, "desktop")}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-medium">
                Mobile Banner Image (Optional)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Optional mobile-specific image"
                  value={mobileImageUrl}
                  onChange={(e) => setMobileImageUrl(e.target.value)}
                  className="flex-1 h-10 px-3 rounded-xl border border-[var(--ll-beige)] text-xs"
                />
                <label className="h-10 px-3 rounded-xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] text-xs inline-flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingTarget === "mobile" ? "Uploading..." : "Upload"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => uploadImg(e, "mobile")}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              placeholder="Slide Order"
              className="w-full h-10 px-3.5 rounded-xl border border-[var(--ll-beige)] text-xs"
            />
            <button
              type="submit"
              className="w-full h-11 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
            >
              {editingId ? "Update Banner" : "Publish Banner"}
            </button>
          </form>

          <div className="lg:col-span-8 space-y-3">
            {banners.map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-2xl p-4 border border-[var(--ll-beige)] flex flex-col sm:flex-row items-center gap-4"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={b.imageUrl}
                  alt={b.title}
                  className="w-32 h-16 rounded-xl object-cover bg-[var(--ll-ivory)]"
                />
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-[#7A6A5C]">
                    {b.placement} • Slide #{b.sortOrder}
                  </span>
                  <p className="font-semibold text-sm">{b.title}</p>
                  <p className="text-xs text-[#6B635B] truncate">
                    Link: {b.ctaLink || "/shop"}{" "}
                    {b.mobileImageUrl ? "• Mobile Banner Set" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(b.id);
                      setPlacement(
                        (b.placement as "HERO" | "PROMO" | "INSTAGRAM") || "HERO"
                      );
                      setTitle(b.title);
                      setSubtitle(b.subtitle || "");
                      setCtaText(b.ctaText || "");
                      setCtaLink(b.ctaLink || "");
                      setImageUrl(b.imageUrl);
                      setMobileImageUrl(b.mobileImageUrl || "");
                      setSortOrder(String(b.sortOrder));
                    }}
                    className="p-2 rounded-lg hover:bg-[var(--ll-ivory)]"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBanner(b)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      b.isActive
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-neutral-200 text-neutral-700"
                    }`}
                  >
                    {b.isActive ? "Visible" : "Hidden"}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBanner(b.id)}
                    className="p-2 text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Homepage Sections & Website Content */}
        <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-xl font-semibold">
              Homepage Section & Content Management
            </h2>
            <button
              type="button"
              onClick={saveHomepageContent}
              className="h-10 px-6 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
            >
              Save Homepage Content
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">
                Announcement Bar Text
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={announcementEnabled}
                  onChange={(e) => setAnnouncementEnabled(e.target.checked)}
                />
                <input
                  type="text"
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  className="flex-1 h-10 px-3 rounded-xl border border-[var(--ll-beige)] text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Brand Tagline</label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[var(--ll-beige)] text-xs"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium mb-1">
                Our Story / About Us Content (Homepage &amp; About Page)
              </label>
              <textarea
                rows={4}
                value={aboutContent}
                onChange={(e) => setAboutContent(e.target.value)}
                placeholder="Edit Our Story text shown on the homepage and About page..."
                className="w-full p-3 rounded-xl border border-[var(--ll-beige)] text-xs leading-relaxed"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
            {Object.keys(sections).map((key) => (
              <label
                key={key}
                className="flex items-center gap-2 text-xs font-medium capitalize p-2 rounded-xl bg-[var(--ll-ivory)]"
              >
                <input
                  type="checkbox"
                  checked={sections[key] !== false}
                  onChange={(e) =>
                    setSections((prev) => ({ ...prev, [key]: e.target.checked }))
                  }
                />
                <span>{key.replace(/([A-Z])/g, " $1")}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Featured, New Arrivals & Best Sellers Quick Placement */}
        <div className="bg-white rounded-2xl p-6 border border-[var(--ll-beige)] space-y-4">
          <h2 className="font-serif text-xl font-semibold">
            Featured, New Arrivals & Best Sellers Placement
          </h2>
          <div className="divide-y divide-[var(--ll-beige)] text-xs">
            {products.map((p) => (
              <div
                key={p.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <span className="font-semibold">{p.name}</span>{" "}
                  <span className="text-[#6B635B]">({p.sku})</span>
                </div>
                <div className="flex gap-2">
                  {(
                    [
                      ["isFeatured", "Featured"],
                      ["isNewArrival", "New Arrival"],
                      ["isBestSeller", "Best Seller"],
                    ] as const
                  ).map(([field, label]) => (
                    <button
                      key={field}
                      type="button"
                      onClick={() => toggleProductFlag(p, field)}
                      className={`px-3 py-1 rounded-full border font-medium ${
                        p[field]
                          ? "bg-[var(--ll-charcoal)] text-white border-[var(--ll-charcoal)]"
                          : "bg-white border-[var(--ll-beige)]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
