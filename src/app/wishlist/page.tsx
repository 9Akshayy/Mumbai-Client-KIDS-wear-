"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatINR } from "@/lib/format";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { CartDrawer } from "@/components/cart/CartDrawer";

interface WishlistRow {
  id: string;
  productId: string;
  variantId: string | null;
  product: {
    id: string;
    name: string;
    slug: string;
    regularPrice: number;
    salePrice: number | null;
    ageGroup: string;
    images: Array<{ url: string }>;
    variants: Array<{
      id: string;
      inventory: { stockQty: number; reservedQty: number } | null;
    }>;
  };
}

export default function WishlistPage() {
  const { addToCart, toggleWishlist } = useStore();
  const [items, setItems] = useState<WishlistRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadWishlist = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/wishlist", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setItems(json.items || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void loadWishlist();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const handleMoveToCart = async (row: WishlistRow) => {
    const availVar =
      row.product.variants.find((v) => v.id === row.variantId) ||
      row.product.variants.find(
        (v) => v.inventory && v.inventory.stockQty - v.inventory.reservedQty > 0
      );
    if (!availVar) return;

    const ok = await addToCart({
      productId: row.product.id,
      variantId: availVar.id,
      quantity: 1,
      productName: row.product.name,
      price: row.product.salePrice ?? row.product.regularPrice,
    });
    if (ok) {
      await toggleWishlist(row.product.id);
      setItems((prev) => prev.filter((i) => i.id !== row.id));
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <StoreHeader
        brandName="AVIXO"
        announcementText="Your saved pieces"
        categories={[]}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-24 md:pb-12">
        <h1 className="font-serif text-3xl sm:text-5xl font-semibold mb-8">
          Saved Wishlist
        </h1>

        {loading ? (
          <p className="text-sm text-[#6B635B]">Loading your saved favourites...</p>
        ) : items.length === 0 ? (
          <div className="rounded-3xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] p-12 text-center space-y-4">
            <Heart className="w-10 h-10 mx-auto text-[#8E8377]" />
            <h2 className="font-serif text-2xl font-medium">
              No saved favourites yet
            </h2>
            <p className="text-sm text-[#6B635B]">
              Tap the heart icon on any outfit to save it for later.
            </p>
            <Link
              href="/shop"
              className="inline-flex h-12 px-8 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium items-center justify-center"
            >
              Browse Kidswear
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-7">
            {items.map((row) => {
              const price =
                row.product.salePrice ?? row.product.regularPrice;
              return (
                <div
                  key={row.id}
                  className="rounded-2xl border border-[var(--ll-beige)] overflow-hidden flex flex-col bg-white"
                >
                  <Link
                    href={`/product/${row.product.slug}`}
                    className="aspect-[4/5] bg-[var(--ll-ivory)] overflow-hidden"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={row.product.images[0]?.url || "/images/prod-baby-romper.jpg"}
                      alt={row.product.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#7A6A5C]">
                        {row.product.ageGroup}
                      </p>
                      <Link
                        href={`/product/${row.product.slug}`}
                        className="font-medium text-sm line-clamp-2 hover:underline mt-0.5"
                      >
                        {row.product.name}
                      </Link>
                      <p className="font-semibold text-sm mt-1">
                        {formatINR(price)}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleMoveToCart(row)}
                        className="flex-1 h-10 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Move to Bag</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await toggleWishlist(row.product.id);
                          setItems((prev) => prev.filter((i) => i.id !== row.id));
                        }}
                        aria-label="Remove from wishlist"
                        className="w-10 h-10 rounded-full border border-[var(--ll-beige)] flex items-center justify-center text-[#8E8377] hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
      <MobileBottomNav />
      <CartDrawer />
    </div>
  );
}
