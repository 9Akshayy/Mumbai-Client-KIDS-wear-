"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Minus, Plus, Trash2, Tag, ArrowRight, ShoppingBag } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatINR } from "@/lib/format";
import { StoreHeader } from "@/components/layout/StoreHeader";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { CartDrawer } from "@/components/cart/CartDrawer";

export default function CartPage() {
  const {
    cartItems,
    cartPricing,
    updateCartQuantity,
    removeCartItem,
    refreshAll,
    showToast,
  } = useStore();

  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponLoading(true);
    try {
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ couponCode: couponInput }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Invalid coupon code");
      } else {
        showToast(`Coupon ${json.pricing?.couponCode} applied!`);
        await refreshAll();
      }
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = async () => {
    await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ couponCode: null }),
    });
    setCouponInput("");
    await refreshAll();
    showToast("Coupon removed");
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <StoreHeader
        brandName="AVIXO"
        announcementText="Complimentary shipping on orders above ₹1,999 across India"
        categories={[]}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-24 md:pb-12">
        <h1 className="font-serif text-3xl sm:text-5xl font-semibold mb-8">
          Your Shopping Bag
        </h1>

        {cartItems.length === 0 ? (
          <div className="rounded-3xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] p-12 text-center space-y-4">
            <ShoppingBag className="w-10 h-10 mx-auto text-[#8E8377]" />
            <h2 className="font-serif text-2xl font-medium">
              Your shopping bag is currently empty
            </h2>
            <p className="text-sm text-[#6B635B]">
              Discover organic cotton, linen, and festive styles crafted for little ones.
            </p>
            <Link
              href="/shop"
              className="inline-flex h-12 px-8 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium items-center justify-center"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            <div className="lg:col-span-8 space-y-4">
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-4 p-4 rounded-2xl border border-[var(--ll-beige)] bg-white"
                >
                  <Link
                    href={`/product/${item.productSlug}`}
                    className="w-24 h-28 sm:w-28 sm:h-32 rounded-xl overflow-hidden bg-[var(--ll-ivory)] shrink-0"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl || "/images/prod-baby-romper.jpg"}
                      alt={item.productName}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 flex flex-col justify-between">
                    <div className="flex justify-between gap-3">
                      <div>
                        <Link
                          href={`/product/${item.productSlug}`}
                          className="font-medium text-base hover:underline"
                        >
                          {item.productName}
                        </Link>
                        <p className="text-xs text-[#6B635B] mt-1">
                          Colour: {item.colourName} • Size: {item.sizeName} • SKU: {item.sku}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCartItem(item.id)}
                        aria-label="Remove item"
                        className="p-2 text-[#8E8377] hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-3">
                      <div className="inline-flex items-center border border-[var(--ll-beige)] rounded-full">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                          className="w-10 h-10 flex items-center justify-center"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                          disabled={item.quantity >= item.availableQty}
                          className="w-10 h-10 flex items-center justify-center disabled:opacity-30"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="font-semibold text-base">
                          {formatINR(item.lineTotal)}
                        </p>
                        {item.regularPrice > item.effectiveUnitPrice && (
                          <p className="text-xs text-[#8E8377] line-through">
                            {formatINR(item.regularPrice * item.quantity)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-4">
              <div className="sticky top-24 rounded-3xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] p-6 space-y-5">
                <h2 className="font-serif text-2xl font-semibold">Order Summary</h2>

                {/* Coupon Form */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#5E5750]">
                    Have a promo code? (Try <code className="font-semibold">WELCOME10</code>)
                  </p>
                  {cartPricing?.couponCode ? (
                    <div className="flex items-center justify-between bg-white px-4 py-2.5 rounded-full border border-[var(--ll-sage)] text-xs font-medium">
                      <span className="inline-flex items-center gap-1.5 text-[#4B6341]">
                        <Tag className="w-3.5 h-3.5" />
                        {cartPricing.couponCode} applied (-{formatINR(cartPricing.couponDiscount)})
                      </span>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="text-red-600 underline"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleApplyCoupon} className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Enter coupon code"
                        className="flex-1 h-11 px-4 rounded-full bg-white border border-[var(--ll-beige)] text-xs uppercase focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={couponLoading || !couponInput.trim()}
                        className="h-11 px-5 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium disabled:opacity-40"
                      >
                        Apply
                      </button>
                    </form>
                  )}
                </div>

                {cartPricing && (
                  <div className="space-y-2.5 text-sm border-t border-[var(--ll-beige)] pt-4">
                    <div className="flex justify-between">
                      <span className="text-[#5E5750]">Subtotal</span>
                      <span>{formatINR(cartPricing.subtotal)}</span>
                    </div>
                    {cartPricing.productDiscount > 0 && (
                      <div className="flex justify-between text-[#4B6341]">
                        <span>Sale Savings</span>
                        <span>-{formatINR(cartPricing.productDiscount)}</span>
                      </div>
                    )}
                    {cartPricing.couponDiscount > 0 && (
                      <div className="flex justify-between text-[#4B6341]">
                        <span>Coupon ({cartPricing.couponCode})</span>
                        <span>-{formatINR(cartPricing.couponDiscount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-[#5E5750]">Shipping</span>
                      <span>
                        {cartPricing.shippingCharge === 0
                          ? "FREE"
                          : formatINR(cartPricing.shippingCharge)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-[#6B635B]">
                      <span>Estimated GST (Included)</span>
                      <span>{formatINR(cartPricing.taxAmount)}</span>
                    </div>
                    <div className="flex justify-between text-base font-semibold border-t border-[var(--ll-beige)] pt-3">
                      <span>Total Payable</span>
                      <span>{formatINR(cartPricing.totalAmount)}</span>
                    </div>
                  </div>
                )}

                <Link
                  href="/checkout"
                  className="w-full h-12 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium flex items-center justify-center gap-2 hover:bg-black transition"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
      <MobileBottomNav />
      <CartDrawer />
    </div>
  );
}
