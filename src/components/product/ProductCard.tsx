"use client";

import React from "react";
import Link from "next/link";
import { Heart, Eye, ShoppingBag, Star } from "lucide-react";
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

  const uniqueColours = Array.from(
    new Map(product.variants.map((v) => [v.colour.id, v.colour])).values()
  );

  const firstAvailableVariant = product.variants.find(
    (v) => v.inventory && v.inventory.stockQty - v.inventory.reservedQty > 0
  );

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!firstAvailableVariant) return;
    if (product.variants.length > 1) {
      setQuickViewProduct(product);
      return;
    }
    await addToCart({
      productId: product.id,
      variantId: firstAvailableVariant.id,
      quantity: 1,
      productName: product.name,
      price: displayPrice,
    });
  };

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)]/60">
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
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          {discount > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-[var(--ll-peach)] text-[var(--ll-charcoal)] text-[10px] font-semibold tracking-wider uppercase">
              {discount}% Off
            </span>
          )}
          {product.isNewArrival && (
            <span className="px-2.5 py-1 rounded-full bg-white/90 text-[var(--ll-charcoal)] text-[10px] font-medium tracking-wider uppercase">
              New
            </span>
          )}
          {product.isDemo && (
            <span className="px-2 py-0.5 rounded-full bg-[var(--ll-sage)]/85 text-white text-[9px] font-medium tracking-wider uppercase">
              Sample
            </span>
          )}
        </div>

        {/* Top-Right Wishlist Button (44px tap target) */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            toggleWishlist(product.id, firstAvailableVariant?.id);
          }}
          aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute top-2 right-2 w-10 h-10 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center shadow-xs hover:bg-white active:scale-95 transition"
        >
          <Heart
            className={`w-4 h-4 ${
              isSaved ? "fill-[#C96C5B] text-[#C96C5B]" : "text-[var(--ll-charcoal)]"
            }`}
          />
        </button>

        {/* Bottom Hover / Mobile Action Bar */}
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 md:opacity-0 md:translate-y-2 md:group-hover:opacity-100 md:group-hover:translate-y-0 transition-all duration-300">
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={!firstAvailableVariant}
            className="flex-1 h-10 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium tracking-wide flex items-center justify-center gap-1.5 hover:bg-black disabled:bg-neutral-400 active:scale-98 transition shadow-sm"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{firstAvailableVariant ? "Quick Add" : "Sold Out"}</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setQuickViewProduct(product);
            }}
            aria-label="Quick view product"
            className="w-10 h-10 rounded-full bg-white/95 text-[var(--ll-charcoal)] flex items-center justify-center hover:bg-white shadow-sm"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Details */}
      <div className="pt-3.5 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] uppercase tracking-[0.1em] text-[#7A6A5C]">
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
          className="block font-medium text-sm sm:text-[15px] leading-snug text-[var(--ll-charcoal)] hover:underline line-clamp-2"
        >
          {product.name}
        </Link>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-baseline gap-2">
            <span className="text-sm sm:text-[15px] font-semibold text-[var(--ll-charcoal)]">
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
      </div>
    </article>
  );
}
