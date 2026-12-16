"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Grid, Search, Heart, ShoppingBag } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { cartCount, wishlistIds, setIsCartOpen } = useStore();

  if (pathname?.startsWith("/admin")) return null;

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname?.startsWith(href);

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[var(--ll-beige)] pb-safe no-print"
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium min-h-[44px] ${
            isActive("/") ? "text-[var(--ll-charcoal)]" : "text-[#8E8377]"
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </Link>

        <Link
          href="/shop"
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium min-h-[44px] ${
            isActive("/shop") ? "text-[var(--ll-charcoal)]" : "text-[#8E8377]"
          }`}
        >
          <Grid className="w-5 h-5" />
          <span>Shop</span>
        </Link>

        <Link
          href="/search"
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium min-h-[44px] ${
            isActive("/search") ? "text-[var(--ll-charcoal)]" : "text-[#8E8377]"
          }`}
        >
          <Search className="w-5 h-5" />
          <span>Search</span>
        </Link>

        <Link
          href="/wishlist"
          className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium min-h-[44px] ${
            isActive("/wishlist") ? "text-[var(--ll-charcoal)]" : "text-[#8E8377]"
          }`}
        >
          <Heart className="w-5 h-5" />
          <span>Wishlist</span>
          {wishlistIds.length > 0 && (
            <span className="absolute top-1.5 right-4 min-w-[15px] h-[15px] px-1 rounded-full bg-[var(--ll-peach)] text-[var(--ll-charcoal)] text-[9px] font-bold flex items-center justify-center">
              {wishlistIds.length}
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[var(--ll-charcoal)] min-h-[44px]"
        >
          <ShoppingBag className="w-5 h-5" />
          <span>Bag</span>
          {cartCount > 0 && (
            <span className="absolute top-1.5 right-4 min-w-[15px] h-[15px] px-1 rounded-full bg-[var(--ll-charcoal)] text-white text-[9px] font-bold flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </button>
      </div>
    </nav>
  );
}
