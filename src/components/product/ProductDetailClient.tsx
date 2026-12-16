"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  ShoppingBag,
  Ruler,
  Truck,
  RotateCcw,
  Star,
  Check,
  Minus,
  Plus,
  X,
  ZoomIn,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatINR, getDiscountPercent } from "@/lib/format";
import { ProductCard, ProductCardData } from "@/components/product/ProductCard";
import { trackConversionEvent } from "@/lib/analytics";

interface VariantDetail {
  id: string;
  sku: string;
  priceOverride: number | null;
  salePriceOverride: number | null;
  imageUrl: string | null;
  size: { id: string; name: string; code: string };
  colour: { id: string; name: string; hexCode: string };
  inventory: { stockQty: number; reservedQty: number; lowStockThreshold: number } | null;
}

interface ReviewDetail {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
  user: { name: string };
}

interface ProductDetailProps {
  product: {
    id: string;
    name: string;
    slug: string;
    sku: string;
    description: string;
    ageGroup: string;
    fabric: string;
    materialInfo: string | null;
    careInstructions: string | null;
    regularPrice: number;
    salePrice: number | null;
    isDemo: boolean;
    avgRating: number;
    reviewCount: number;
    category: { name: string; slug: string };
    subcategory: { name: string; slug: string } | null;
    images: Array<{ id: string; url: string; altText: string | null }>;
    variants: VariantDetail[];
    reviews: ReviewDetail[];
  };
  relatedProducts: ProductCardData[];
  returnPolicyDays: number;
}

export function ProductDetailClient({
  product,
  relatedProducts,
  returnPolicyDays,
}: ProductDetailProps) {
  const router = useRouter();
  const { addToCart, toggleWishlist, wishlistIds, user, showToast } = useStore();

  const isSaved = wishlistIds.includes(product.id);
  const firstAvail =
    product.variants.find(
      (v) => v.inventory && v.inventory.stockQty - v.inventory.reservedQty > 0
    ) || product.variants[0];

  const [selectedColourId, setSelectedColourId] = useState(
    firstAvail?.colour.id || ""
  );
  const [selectedSizeId, setSelectedSizeId] = useState(
    firstAvail?.size.id || ""
  );
  const [activeImage, setActiveImage] = useState(
    product.images[0]?.url || "/images/prod-baby-romper.jpg"
  );
  const [zoomActive, setZoomActive] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [quantity, setQuantity] = useState(1);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);
  const [adding, setAdding] = useState(false);

  // PIN code checker
  const [pincode, setPincode] = useState("");
  const [pinLoading, setPinLoading] = useState(false);
  const [pinResult, setPinResult] = useState<{
    serviceable: boolean;
    message: string;
  } | null>(null);

  // Review form
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [revSubmitting, setRevSubmitting] = useState(false);

  // Recently viewed
  const [recentlyViewed, setRecentlyViewed] = useState<
    Array<{ slug: string; name: string; image: string; price: number }>
  >([]);

  useEffect(() => {
    trackConversionEvent("view_item", {
      value: product.salePrice ?? product.regularPrice,
      items: [
        {
          item_id: product.id,
          item_name: product.name,
          price: product.salePrice ?? product.regularPrice,
        },
      ],
    });

    try {
      const key = "ll_recently_viewed";
      const existing = JSON.parse(localStorage.getItem(key) || "[]") as Array<{
        slug: string;
        name: string;
        image: string;
        price: number;
      }>;
      const t = setTimeout(() => {
        setRecentlyViewed(existing.filter((p) => p.slug !== product.slug).slice(0, 4));
      }, 0);
      const updated = [
        {
          slug: product.slug,
          name: product.name,
          image: product.images[0]?.url || "/images/prod-baby-romper.jpg",
          price: product.salePrice ?? product.regularPrice,
        },
        ...existing.filter((p) => p.slug !== product.slug),
      ].slice(0, 6);
      localStorage.setItem(key, JSON.stringify(updated));
      return () => clearTimeout(t);
    } catch {
      // Ignore storage failures
    }
  }, [product]);

  const colours = Array.from(
    new Map(product.variants.map((v) => [v.colour.id, v.colour])).values()
  );

  const sizesForColour = product.variants.filter(
    (v) => v.colour.id === selectedColourId
  );

  const selectedVariant =
    product.variants.find(
      (v) => v.colour.id === selectedColourId && v.size.id === selectedSizeId
    ) || sizesForColour[0];

  const availableQty = selectedVariant?.inventory
    ? Math.max(
        0,
        selectedVariant.inventory.stockQty - selectedVariant.inventory.reservedQty
      )
    : 0;

  const regularPrice = selectedVariant?.priceOverride ?? product.regularPrice;
  const salePrice = selectedVariant?.salePriceOverride ?? product.salePrice;
  const effectivePrice =
    salePrice && salePrice < regularPrice ? salePrice : regularPrice;
  const discount = getDiscountPercent(regularPrice, salePrice);

  const handleAdd = async (buyNow = false) => {
    if (!selectedVariant || availableQty <= 0) return;
    setAdding(true);
    const ok = await addToCart({
      productId: product.id,
      variantId: selectedVariant.id,
      quantity,
      openDrawer: !buyNow,
      productName: product.name,
      price: effectivePrice,
    });
    setAdding(false);
    if (ok && buyNow) {
      router.push("/checkout");
    }
  };

  const handleCheckPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinLoading(true);
    setPinResult(null);
    try {
      const res = await fetch(
        `/api/shipping/serviceability?pincode=${encodeURIComponent(pincode)}`
      );
      const json = await res.json();
      if (!res.ok) {
        setPinResult({ serviceable: false, message: json.error || "Invalid PIN code" });
      } else {
        setPinResult({ serviceable: json.serviceable, message: json.message });
      }
    } finally {
      setPinLoading(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Unable to submit review");
      } else {
        showToast(json.message);
        setRevTitle("");
        setRevComment("");
      }
    } finally {
      setRevSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#7A6A5C] mb-6 flex flex-wrap items-center gap-1.5">
        <Link href="/" className="hover:underline">Home</Link>
        <span>/</span>
        <Link href={`/category/${product.category.slug}`} className="hover:underline">
          {product.category.name}
        </Link>
        {product.subcategory && (
          <>
            <span>/</span>
            <Link href={`/category/${product.subcategory.slug}`} className="hover:underline">
              {product.subcategory.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-[var(--ll-charcoal)] font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div
            className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-[var(--ll-ivory)] border border-[var(--ll-beige)] cursor-zoom-in"
            onMouseEnter={() => setZoomActive(true)}
            onMouseLeave={() => setZoomActive(false)}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              setZoomPos({ x, y });
            }}
            onClick={() => setZoomActive((prev) => !prev)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeImage}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-300"
              style={
                zoomActive
                  ? {
                      transform: "scale(1.65)",
                      transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                    }
                  : undefined
              }
            />
            <span className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-white/85 text-[11px] font-medium flex items-center gap-1.5 pointer-events-none">
              <ZoomIn className="w-3.5 h-3.5" />
              <span>{zoomActive ? "Zoomed" : "Hover or tap to zoom"}</span>
            </span>
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {product.images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImage(img.url)}
                  className={`w-20 h-24 rounded-xl overflow-hidden border-2 shrink-0 transition ${
                    activeImage === img.url
                      ? "border-[var(--ll-charcoal)]"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={img.altText || product.name}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2 border-b border-[var(--ll-beige)] pb-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#7A6A5C] font-semibold">
                {product.ageGroup} • SKU: {selectedVariant?.sku || product.sku}
              </span>
              {product.isDemo && (
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--ll-sage)]/25 text-[var(--ll-charcoal)] text-[10px] font-semibold uppercase">
                  Sample Catalog Item
                </span>
              )}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight">
              {product.name}
            </h1>

            <div className="flex items-center gap-4 pt-1">
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-semibold">
                  {formatINR(effectivePrice)}
                </span>
                {discount > 0 && (
                  <>
                    <span className="text-base text-[#8E8377] line-through">
                      {formatINR(regularPrice)}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--ll-peach)] text-xs font-semibold">
                      Save {discount}%
                    </span>
                  </>
                )}
              </div>
              {product.reviewCount > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-medium">
                  <Star className="w-3.5 h-3.5 fill-[#D4A359] text-[#D4A359]" />
                  {product.avgRating.toFixed(1)} ({product.reviewCount} reviews)
                </span>
              )}
            </div>
            <p className="text-xs text-[#6B635B]">Inclusive of all taxes (GST).</p>
          </div>

          <p className="text-sm sm:text-base text-[#4B453F] leading-relaxed">
            {product.description}
          </p>

          {/* Colour Selection */}
          <div>
            <p className="text-xs uppercase tracking-[0.12em] font-semibold mb-2.5">
              Colour:{" "}
              <span className="font-normal text-[#6B635B]">
                {colours.find((c) => c.id === selectedColourId)?.name}
              </span>
            </p>
            <div className="flex flex-wrap gap-2.5">
              {colours.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedColourId(c.id);
                    const nextVar =
                      product.variants.find(
                        (v) =>
                          v.colour.id === c.id &&
                          v.inventory &&
                          v.inventory.stockQty - v.inventory.reservedQty > 0
                      ) || product.variants.find((v) => v.colour.id === c.id);
                    if (nextVar) {
                      setSelectedSizeId(nextVar.size.id);
                      if (nextVar.imageUrl) setActiveImage(nextVar.imageUrl);
                    }
                    setQuantity(1);
                  }}
                  aria-label={c.name}
                  className={`h-11 px-3.5 rounded-full border inline-flex items-center gap-2 text-xs font-medium transition ${
                    selectedColourId === c.id
                      ? "border-[var(--ll-charcoal)] bg-[var(--ll-ivory)]"
                      : "border-[var(--ll-beige)] bg-white"
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-black/15"
                    style={{ backgroundColor: c.hexCode }}
                  />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Size Selection + Size Chart */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-xs uppercase tracking-[0.12em] font-semibold">
                Select Size
              </p>
              <button
                type="button"
                onClick={() => setSizeChartOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium underline underline-offset-4 text-[#5E5750]"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>Size Chart</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {sizesForColour.map((v) => {
                const avail = v.inventory
                  ? Math.max(0, v.inventory.stockQty - v.inventory.reservedQty)
                  : 0;
                const active = selectedVariant?.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={avail <= 0}
                    onClick={() => {
                      setSelectedSizeId(v.size.id);
                      setQuantity(1);
                    }}
                    className={`min-h-[44px] px-4 rounded-full text-xs font-medium border transition ${
                      avail <= 0
                        ? "opacity-40 line-through border-[var(--ll-beige)] cursor-not-allowed bg-neutral-50"
                        : active
                        ? "bg-[var(--ll-charcoal)] text-white border-[var(--ll-charcoal)]"
                        : "bg-white border-[var(--ll-beige)] hover:border-[var(--ll-charcoal)]"
                    }`}
                  >
                    {v.size.name}
                  </button>
                );
              })}
            </div>

            {/* Live Stock Status */}
            <p className="text-xs mt-2.5">
              {availableQty <= 0 ? (
                <span className="text-red-600 font-medium">
                  Currently out of stock in this combination
                </span>
              ) : availableQty <= (selectedVariant?.inventory?.lowStockThreshold ?? 5) ? (
                <span className="text-[#B85D43] font-medium">
                  Only {availableQty} left in stock — order soon
                </span>
              ) : (
                <span className="text-[#4B6341] font-medium">
                  In stock ({availableQty} units ready to ship)
                </span>
              )}
            </p>
          </div>

          {/* Quantity + Actions */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center border border-[var(--ll-beige)] rounded-full h-12 px-1 bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[var(--ll-ivory)]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-9 text-center text-sm font-semibold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.max(1, availableQty), q + 1))
                  }
                  disabled={quantity >= availableQty}
                  aria-label="Increase quantity"
                  className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[var(--ll-ivory)] disabled:opacity-30"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={adding || availableQty <= 0}
                onClick={() => handleAdd(false)}
                className="flex-1 min-w-[180px] h-12 px-6 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-black disabled:bg-neutral-300 transition"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{availableQty <= 0 ? "Out of Stock" : "Add to Bag"}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id, selectedVariant?.id)}
                aria-label="Toggle wishlist"
                className="w-12 h-12 rounded-full border border-[var(--ll-beige)] flex items-center justify-center hover:border-[var(--ll-charcoal)] transition"
              >
                <Heart
                  className={`w-5 h-5 ${
                    isSaved ? "fill-[#C96C5B] text-[#C96C5B]" : ""
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              disabled={adding || availableQty <= 0}
              onClick={() => handleAdd(true)}
              className="w-full h-12 rounded-full bg-[var(--ll-peach)] text-[var(--ll-charcoal)] text-sm font-semibold hover:brightness-95 disabled:opacity-40 transition"
            >
              Buy Now — Express Checkout
            </button>
          </div>

          {/* Delivery PIN code checker */}
          <div className="rounded-2xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider">
              <Truck className="w-4 h-4 text-[#6D7B64]" />
              <span>Check Delivery Availability</span>
            </div>
            <form onSubmit={handleCheckPin} className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                placeholder="Enter 6-digit PIN code (e.g. 400050)"
                className="flex-1 h-11 px-4 rounded-full bg-white border border-[var(--ll-beige)] text-xs focus:outline-none focus:border-[var(--ll-charcoal)]"
              />
              <button
                type="submit"
                disabled={pinLoading || pincode.length !== 6}
                className="h-11 px-5 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium disabled:opacity-40"
              >
                {pinLoading ? "Checking..." : "Check"}
              </button>
            </form>
            {pinResult && (
              <p
                className={`text-xs flex items-center gap-1.5 ${
                  pinResult.serviceable ? "text-[#4B6341]" : "text-red-600"
                }`}
              >
                {pinResult.serviceable && <Check className="w-3.5 h-3.5" />}
                <span>{pinResult.message}</span>
              </p>
            )}
          </div>

          {/* Fabric, Care, Return Info */}
          <div className="divide-y divide-[var(--ll-beige)] border-y border-[var(--ll-beige)] text-sm">
            <div className="py-3.5">
              <p className="text-xs uppercase tracking-wider font-semibold text-[#7A6A5C]">
                Fabric & Material
              </p>
              <p className="mt-1 font-medium">{product.fabric}</p>
              {product.materialInfo && (
                <p className="text-xs text-[#6B635B] mt-1">{product.materialInfo}</p>
              )}
            </div>
            {product.careInstructions && (
              <div className="py-3.5">
                <p className="text-xs uppercase tracking-wider font-semibold text-[#7A6A5C]">
                  Care Instructions
                </p>
                <p className="text-xs text-[#5E5750] mt-1">
                  {product.careInstructions}
                </p>
              </div>
            )}
            <div className="py-3.5 flex items-start gap-2.5">
              <RotateCcw className="w-4 h-4 text-[#6D7B64] shrink-0 mt-0.5" />
              <div className="text-xs text-[#5E5750]">
                <strong className="text-[var(--ll-charcoal)]">
                  {returnPolicyDays}-Day Easy Returns & Exchanges:
                </strong>{" "}
                Unworn items with original tags are eligible for complimentary size
                exchange or refund across India.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews */}
      <section className="mt-16 pt-12 border-t border-[var(--ll-beige)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-serif text-3xl font-semibold">
              Customer Reviews
            </h2>
            <p className="text-sm text-[#6B635B]">
              {product.reviewCount > 0
                ? `${product.avgRating.toFixed(1)} out of 5 stars based on ${product.reviewCount} verified review(s).`
                : "No approved reviews yet for this garment."}
            </p>

            {user ? (
              <form
                onSubmit={handleSubmitReview}
                className="bg-[var(--ll-ivory)] rounded-2xl p-5 border border-[var(--ll-beige)] space-y-3"
              >
                <p className="text-xs uppercase tracking-wider font-semibold">
                  Write a Review
                </p>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRevRating(star)}
                      className="p-1"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= revRating
                            ? "fill-[#D4A359] text-[#D4A359]"
                            : "text-[#C9C1B8]"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  placeholder="Headline (e.g. So gentle on skin)"
                  className="w-full h-10 px-3.5 rounded-xl bg-white border border-[var(--ll-beige)] text-xs"
                />
                <textarea
                  required
                  rows={3}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Share fit, fabric softness, and wash experience..."
                  className="w-full p-3.5 rounded-xl bg-white border border-[var(--ll-beige)] text-xs"
                />
                <button
                  type="submit"
                  disabled={revSubmitting}
                  className="h-10 px-5 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
                >
                  {revSubmitting ? "Submitting..." : "Submit Review"}
                </button>
              </form>
            ) : (
              <p className="text-xs text-[#6B635B]">
                <Link href="/login" className="underline font-medium">
                  Sign in
                </Link>{" "}
                to leave a review after your purchase.
              </p>
            )}
          </div>

          <div className="lg:col-span-7 space-y-4">
            {product.reviews.map((r) => (
              <div
                key={r.id}
                className="p-5 rounded-2xl border border-[var(--ll-beige)] space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: r.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="w-3.5 h-3.5 fill-[#D4A359] text-[#D4A359]"
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-[#7A6A5C]">
                    {r.user.name}
                    {r.isVerifiedPurchase ? " • Verified Buyer" : ""}
                  </span>
                </div>
                {r.title && <h3 className="text-sm font-semibold">{r.title}</h3>}
                <p className="text-sm text-[#5E5750]">{r.comment}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[var(--ll-beige)]">
          <h2 className="font-serif text-3xl font-semibold mb-7">
            You May Also Love
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-7">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Products */}
      {recentlyViewed.length > 0 && (
        <section className="mt-14 pt-10 border-t border-[var(--ll-beige)]">
          <h2 className="font-serif text-2xl font-semibold mb-6">
            Recently Viewed
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {recentlyViewed.map((rv) => (
              <Link
                key={rv.slug}
                href={`/product/${rv.slug}`}
                className="group rounded-2xl border border-[var(--ll-beige)] overflow-hidden bg-[var(--ll-ivory)]"
              >
                <div className="aspect-[4/5] overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={rv.image}
                    alt={rv.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                </div>
                <div className="p-3 bg-white">
                  <p className="text-xs font-medium line-clamp-1">{rv.name}</p>
                  <p className="text-xs font-semibold mt-0.5">{formatINR(rv.price)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Size Chart Modal */}
      {sizeChartOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setSizeChartOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl font-semibold">
                Children’s Size Guide (India)
              </h3>
              <button
                type="button"
                onClick={() => setSizeChartOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-[var(--ll-ivory)] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--ll-beige)] text-[#7A6A5C]">
                    <th className="py-2 pr-3">Age / Size</th>
                    <th className="py-2 pr-3">Height (cm)</th>
                    <th className="py-2 pr-3">Chest (in)</th>
                    <th className="py-2">Waist (in)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ll-beige)]/60">
                  {[
                    ["0–3M", "56–62", "16.5", "16.5"],
                    ["3–6M", "62–68", "17.5", "17"],
                    ["6–12M", "68–76", "18.5", "18"],
                    ["12–24M", "80–92", "20", "19"],
                    ["2–4Y", "92–104", "21.5", "20.5"],
                    ["5–8Y", "110–128", "24–26", "22–23.5"],
                    ["9–12Y", "134–152", "27.5–30", "24.5–26.5"],
                    ["13–16Y", "158–170", "31.5–34.5", "27.5–29.5"],
                  ].map((row) => (
                    <tr key={row[0]}>
                      <td className="py-2 pr-3 font-medium">{row[0]}</td>
                      <td className="py-2 pr-3">{row[1]}</td>
                      <td className="py-2 pr-3">{row[2]}</td>
                      <td className="py-2">{row[3]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
