"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Heart, Eye, ShoppingBag, Star, ArrowUpRight } from "lucide-react";
import { useStore, QuickViewProduct } from "@/components/providers/StoreProvider";
import { formatINR, getDiscountPercent } from "@/lib/format";

export interface ProductCardData extends QuickViewProduct {
  isDemo?: boolean;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  avgRating?: number;
  reviewCount?: number;
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const { wishlistIds, toggleWishlist, addToCart, setQuickViewProduct } =
    useStore();
  const isSaved = wishlistIds.includes(product.id);

  const primaryImage =
    product.images[0]?.url || "/images/prod-baby-romper.jpg";
  const discount = getDiscountPercent(product.regularPrice, product.salePrice);
  const displayPrice =
    product.salePrice && product.salePrice < product.regularPrice
      ? product.salePrice
      : product.regularPrice;

  const uniqueColours = useMemo(
    () =>
      Array.from(
        new Map(product.variants.map((v) => [v.colour.id, v.colour])).values()
      ),
    [product.variants]
  );

  // Deduplicate available sizes while preserving stock status
  const sizeOptions = useMemo(() => {
    const map = new Map<
      string,
      { id: string; code: string; name: string; inStock: boolean }
    >();
    for (const v of product.variants) {
      const avail = v.inventory
        ? Math.max(0, v.inventory.stockQty - v.inventory.reservedQty)
        : 0;
      const prev = map.get(v.size.id);
      map.set(v.size.id, {
        id: v.size.id,
        code: v.size.code || v.size.name,
        name: v.size.name,
        inStock: Boolean(prev?.inStock) || avail > 0,
      });
    }
    return Array.from(map.values());
  }, [product.variants]);

  const defaultVariant = useMemo(
    () =>
      product.variants.find(
        (v) => v.inventory && v.inventory.stockQty - v.inventory.reservedQty > 0
      ) || product.variants[0],
    [product.variants]
  );

  const [selectedSizeId, setSelectedSizeId] = useState<string>(
    () => defaultVariant?.size.id || sizeOptions[0]?.id || ""
  );
  const [adding, setAdding] = useState(false);

  const selectedVariant = useMemo(() => {
    if (!selectedSizeId) return defaultVariant;
    const inStockForSize = product.variants.find(
      (v) =>
        v.size.id === selectedSizeId &&
        v.inventory &&
        v.inventory.stockQty - v.inventory.reservedQty > 0
    );
    return (
      inStockForSize ||
      product.variants.find((v) => v.size.id === selectedSizeId) ||
      defaultVariant
    );
  }, [defaultVariant, product.variants, selectedSizeId]);

  const isSelectedAvailable = Boolean(
    selectedVariant?.inventory &&
      selectedVariant.inventory.stockQty - selectedVariant.inventory.reservedQty > 0
  );

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!selectedVariant || !isSelectedAvailable) return;
    setAdding(true);
    await addToCart({
      productId: product.id,
      variantId: selectedVariant.id,
      quantity: 1,
      productName: product.name,
      price: displayPrice,
    });
    setAdding(false);
  };

  return (
    <article className="group flex flex-col bg-white rounded-2xl border border-[var(--ll-beige)]/70 p-2.5 sm:p-3 transition-shadow hover:shadow-md">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[var(--ll-ivory)]">
        <Link href={`/product/${product.slug}`} className="block w-full h-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={primaryImage}
            alt={product.images[0]?.altText || product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5 pointer-events-none">
          {discount > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-[var(--ll-peach)] text-[var(--ll-charcoal)] text-[10px] font-semibold tracking-wider uppercase">
              {discount}% Off
            </span>
          )}
          {product.isNewArrival && (
            <span className="px-2.5 py-1 rounded-full bg-white/95 text-[var(--ll-charcoal)] text-[10px] font-medium tracking-wider uppercase">
              New
            </span>
          )}
        </div>

        {/* Top-Right Wishlist & Quick View */}
        <div className="absolute top-2 right-2 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              toggleWishlist(product.id, selectedVariant?.id || defaultVariant?.id);
            }}
            aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
            className="w-9 h-9 rounded-full bg-white/95 backdrop-blur-xs flex items-center justify-center shadow-xs hover:bg-white active:scale-95 transition"
          >
            <Heart
              className={`w-4 h-4 ${
                isSaved ? "fill-[#C96C5B] text-[#C96C5B]" : "text-[var(--ll-charcoal)]"
              }`}
            />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setQuickViewProduct(product);
            }}
            aria-label="Quick view product"
            className="w-9 h-9 rounded-full bg-white/95 backdrop-blur-xs text-[var(--ll-charcoal)] flex items-center justify-center shadow-xs hover:bg-white active:scale-95 transition"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Details */}
      <div className="pt-3 flex-1 flex flex-col justify-between gap-2.5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.1em] text-[#7A6A5C] font-medium">
              {product.ageGroup}
            </span>
            {product.reviewCount && product.reviewCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#5E5750]">
                <Star className="w-3 h-3 fill-[#D4A359] text-[#D4A359]" />
                {product.avgRating?.toFixed(1)} ({product.reviewCount})
              </span>
            ) : null}
          </div>

          <Link
            href={`/product/${product.slug}`}
            className="block font-medium text-sm sm:text-[15px] leading-snug text-[var(--ll-charcoal)] hover:underline line-clamp-2 min-h-[2.5rem]"
          >
            {product.name}
          </Link>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-sm sm:text-base font-semibold text-[var(--ll-charcoal)]">
                {formatINR(displayPrice)}
              </span>
              {discount > 0 && (
                <span className="text-xs text-[#8E8377] line-through">
                  {formatINR(product.regularPrice)}
                </span>
              )}
            </div>

            {uniqueColours.length > 0 && (
              <div className="flex items-center gap-1">
                {uniqueColours.slice(0, 4).map((c) => (
                  <span
                    key={c.id}
                    title={c.name}
                    className="w-3.5 h-3.5 rounded-full border border-[#D6CEC4]"
                    style={{ backgroundColor: c.hexCode }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Available Sizes */}
          {sizeOptions.length > 0 && (
            <div className="pt-1">
              <p className="text-[10px] uppercase tracking-[0.08em] text-[#7A6A5C] mb-1">
                Sizes
              </p>
              <div className="flex flex-wrap gap-1">
                {sizeOptions.slice(0, 4).map((sz) => {
                  const active = selectedVariant?.size.id === sz.id;
                  return (
                    <button
                      key={sz.id}
                      type="button"
                      disabled={!sz.inStock}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedSizeId(sz.id);
                      }}
                      className={`px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-medium border transition ${
                        !sz.inStock
                          ? "border-[#E6DFD5] text-[#B8AFA5] line-through cursor-not-allowed bg-[#FAF8F5]"
                          : active
                          ? "border-[var(--ll-charcoal)] bg-[var(--ll-charcoal)] text-white"
                          : "border-[var(--ll-beige)] text-[var(--ll-charcoal)] bg-[var(--ll-ivory)]/60 hover:border-[var(--ll-charcoal)]"
                      }`}
                    >
                      {sz.code}
                    </button>
                  );
                })}
                {sizeOptions.length > 4 && (
                  <Link
                    href={`/product/${product.slug}`}
                    className="px-1.5 py-0.5 text-[10px] text-[#7A6A5C] underline"
                  >
                    +{sizeOptions.length - 4}
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Add to Cart + View Product */}
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!isSelectedAvailable || adding}
            className="h-9 sm:h-10 px-2 rounded-full bg-[var(--ll-charcoal)] text-white text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1 hover:bg-black disabled:bg-neutral-400 active:scale-98 transition"
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {adding
                ? "Adding..."
                : isSelectedAvailable
                ? "Add to Cart"
                : "Sold Out"}
            </span>
          </button>
          <Link
            href={`/product/${product.slug}`}
            className="h-9 sm:h-10 px-2 rounded-full border border-[var(--ll-charcoal)]/30 text-[var(--ll-charcoal)] text-[11px] sm:text-xs font-medium flex items-center justify-center gap-1 hover:border-[var(--ll-charcoal)] hover:bg-[var(--ll-ivory)] transition"
          >
            <span className="truncate">View Product</span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
          </Link>
        </div>
      </div>
    </article>
  );
}
