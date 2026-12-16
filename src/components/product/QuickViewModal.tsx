"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { X, ShoppingBag } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatINR } from "@/lib/format";

export function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart } = useStore();
  const [selectedColourId, setSelectedColourId] = useState<string>("");
  const [selectedSizeId, setSelectedSizeId] = useState<string>("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (quickViewProduct && quickViewProduct.variants.length > 0) {
      const firstAvail =
        quickViewProduct.variants.find(
          (v) => v.inventory && v.inventory.stockQty - v.inventory.reservedQty > 0
        ) || quickViewProduct.variants[0];
      const t = setTimeout(() => {
        setSelectedColourId(firstAvail.colour.id);
        setSelectedSizeId(firstAvail.size.id);
      }, 0);
      return () => clearTimeout(t);
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const colours = Array.from(
    new Map(quickViewProduct.variants.map((v) => [v.colour.id, v.colour])).values()
  );
  const sizesForColour = quickViewProduct.variants.filter(
    (v) => v.colour.id === selectedColourId
  );
  const selectedVariant =
    quickViewProduct.variants.find(
      (v) => v.colour.id === selectedColourId && v.size.id === selectedSizeId
    ) || sizesForColour[0];

  const availableQty = selectedVariant?.inventory
    ? Math.max(
        0,
        selectedVariant.inventory.stockQty - selectedVariant.inventory.reservedQty
      )
    : 0;

  const regularPrice =
    selectedVariant?.priceOverride ?? quickViewProduct.regularPrice;
  const salePrice =
    selectedVariant?.salePriceOverride ?? quickViewProduct.salePrice;
  const effectivePrice =
    salePrice && salePrice < regularPrice ? salePrice : regularPrice;

  const handleAdd = async () => {
    if (!selectedVariant || availableQty <= 0) return;
    setAdding(true);
    const ok = await addToCart({
      productId: quickViewProduct.id,
      variantId: selectedVariant.id,
      quantity: 1,
      productName: quickViewProduct.name,
      price: effectivePrice,
    });
    setAdding(false);
    if (ok) setQuickViewProduct(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-xs"
        onClick={() => setQuickViewProduct(null)}
      />
      <div className="relative z-10 w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl max-h-[90dvh] overflow-y-auto pb-safe">
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-20 w-10 h-10 rounded-full bg-white/90 border border-[var(--ll-beige)] flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2">
          <div className="aspect-square bg-[var(--ll-ivory)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={quickViewProduct.images[0]?.url || "/images/prod-baby-romper.jpg"}
              alt={quickViewProduct.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="p-6 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#7A6A5C]">
                  {quickViewProduct.ageGroup} • {quickViewProduct.fabric}
                </p>
                <h3 className="font-serif text-2xl font-semibold mt-1">
                  {quickViewProduct.name}
                </h3>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-lg font-semibold">
                    {formatINR(effectivePrice)}
                  </span>
                  {salePrice && salePrice < regularPrice && (
                    <span className="text-sm text-[#8E8377] line-through">
                      {formatINR(regularPrice)}
                    </span>
                  )}
                </div>
              </div>

              {/* Colour Selector */}
              <div>
                <p className="text-xs font-medium mb-2">
                  Colour:{" "}
                  <span className="text-[#6B635B]">
                    {colours.find((c) => c.id === selectedColourId)?.name}
                  </span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {colours.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedColourId(c.id);
                        const firstForColour = quickViewProduct.variants.find(
                          (v) => v.colour.id === c.id
                        );
                        if (firstForColour) setSelectedSizeId(firstForColour.size.id);
                      }}
                      aria-label={c.name}
                      className={`w-9 h-9 rounded-full border-2 flex items-center justify-center transition ${
                        selectedColourId === c.id
                          ? "border-[var(--ll-charcoal)] scale-105"
                          : "border-[#D6CEC4]"
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-full border border-black/10"
                        style={{ backgroundColor: c.hexCode }}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Size Selector */}
              <div>
                <p className="text-xs font-medium mb-2">Select Size</p>
                <div className="flex flex-wrap gap-2">
                  {sizesForColour.map((v) => {
                    const avail = v.inventory
                      ? v.inventory.stockQty - v.inventory.reservedQty
                      : 0;
                    const active = v.size.id === selectedVariant?.size.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={avail <= 0}
                        onClick={() => setSelectedSizeId(v.size.id)}
                        className={`min-h-[40px] px-3.5 rounded-full text-xs font-medium border transition ${
                          avail <= 0
                            ? "opacity-40 line-through border-[var(--ll-beige)] cursor-not-allowed"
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
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                disabled={adding || availableQty <= 0}
                onClick={handleAdd}
                className="w-full h-12 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-black disabled:bg-neutral-300 transition"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>
                  {availableQty <= 0
                    ? "Out of Stock"
                    : adding
                    ? "Adding..."
                    : "Add to Shopping Bag"}
                </span>
              </button>
              <Link
                href={`/product/${quickViewProduct.slug}`}
                onClick={() => setQuickViewProduct(null)}
                className="block text-center text-xs text-[#6B635B] underline underline-offset-4 py-1.5"
              >
                View Full Product Details
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
