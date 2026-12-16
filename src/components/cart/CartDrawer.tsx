"use client";

import React from "react";
import Link from "next/link";
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatINR } from "@/lib/format";

export function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    cartItems,
    cartPricing,
    updateCartQuantity,
    removeCartItem,
  } = useStore();

  if (!isCartOpen) return null;

  const threshold = cartPricing?.freeShippingThreshold ?? 1999;
  const subtotal = cartPricing?.subtotal ?? 0;
  const progress = Math.min(100, Math.round((subtotal / threshold) * 100));

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs"
        onClick={() => setIsCartOpen(false)}
      />
      <aside className="relative z-10 w-full max-w-md h-[100dvh] bg-white flex flex-col shadow-2xl pt-safe pb-safe">
        <div className="px-5 py-4 border-b border-[var(--ll-beige)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5" />
            <h2 className="font-serif text-xl font-semibold">Shopping Bag</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close shopping bag"
            className="w-10 h-10 rounded-full hover:bg-[var(--ll-ivory)] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping progress bar */}
        <div className="px-5 py-3 bg-[var(--ll-ivory)] border-b border-[var(--ll-beige)]">
          <p className="text-xs text-[var(--ll-charcoal)] mb-1.5">
            {cartPricing && cartPricing.amountToFreeShipping > 0
              ? `Add ${formatINR(cartPricing.amountToFreeShipping)} more for complimentary shipping`
              : subtotal > 0
              ? "You've unlocked complimentary shipping across India!"
              : `Complimentary shipping on orders above ${formatINR(threshold)}`}
          </p>
          <div className="w-full h-1.5 rounded-full bg-[var(--ll-beige)] overflow-hidden">
            <div
              className="h-full bg-[var(--ll-sage)] transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {cartItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="w-16 h-16 rounded-full bg-[var(--ll-ivory)] flex items-center justify-center">
                <ShoppingBag className="w-7 h-7 text-[#8E8377]" />
              </div>
              <div>
                <p className="font-serif text-xl font-medium">Your bag is empty</p>
                <p className="text-xs text-[#6B635B] mt-1">
                  Explore organic essentials & heirloom outfits for little ones.
                </p>
              </div>
              <Link
                href="/shop"
                onClick={() => setIsCartOpen(false)}
                className="px-6 py-3 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium tracking-wide"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            cartItems.map((item) => (
              <div
                key={item.id}
                className="flex gap-3.5 pb-4 border-b border-[var(--ll-beige)]/60"
              >
                <Link
                  href={`/product/${item.productSlug}`}
                  onClick={() => setIsCartOpen(false)}
                  className="w-20 h-24 rounded-xl overflow-hidden bg-[var(--ll-ivory)] shrink-0"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl || "/images/prod-baby-romper.jpg"}
                    alt={item.productName}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/product/${item.productSlug}`}
                        onClick={() => setIsCartOpen(false)}
                        className="text-sm font-medium leading-snug line-clamp-2 hover:underline"
                      >
                        {item.productName}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeCartItem(item.id)}
                        aria-label={`Remove ${item.productName}`}
                        className="p-1.5 text-[#8E8377] hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#6B635B] mt-0.5">
                      {item.colourName} • {item.sizeName}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="inline-flex items-center border border-[var(--ll-beige)] rounded-full">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-9 h-9 flex items-center justify-center text-[var(--ll-charcoal)]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-medium">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                        disabled={item.quantity >= item.availableQty}
                        aria-label="Increase quantity"
                        className="w-9 h-9 flex items-center justify-center text-[var(--ll-charcoal)] disabled:opacity-30"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="text-sm font-semibold">
                      {formatINR(item.lineTotal)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Checkout CTA */}
        {cartItems.length > 0 && cartPricing && (
          <div className="p-5 border-t border-[var(--ll-beige)] bg-[var(--ll-ivory)] space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5E5750]">Subtotal</span>
              <span className="font-semibold text-base">
                {formatINR(cartPricing.subtotal)}
              </span>
            </div>
            <p className="text-[11px] text-[#6B635B]">
              Taxes included. Shipping & coupons calculated at checkout.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/cart"
                onClick={() => setIsCartOpen(false)}
                className="h-12 rounded-full border border-[var(--ll-charcoal)] text-xs font-medium flex items-center justify-center hover:bg-white transition"
              >
                View Bag
              </Link>
              <Link
                href="/checkout"
                onClick={() => setIsCartOpen(false)}
                className="h-12 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-black transition"
              >
                <span>Checkout</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
