"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  User,
  Heart,
  ShoppingBag,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { BrandLogo } from "@/components/layout/BrandLogo";

export interface NavCategoryItem {
  id: string;
  name: string;
  slug: string;
  children: Array<{ id: string; name: string; slug: string }>;
}

interface StoreHeaderProps {
  brandName: string;
  tagline?: string | null;
  logoUrl?: string | null;
  announcementText?: string;
  announcementEnabled?: boolean;
  categories: NavCategoryItem[];
}

export function StoreHeader({
  brandName = "AVIXO",
  tagline = "Little Style. Big Smiles.",
  logoUrl = "/images/avixo-logo.png",
  announcementText,
  announcementEnabled = true,
  categories,
}: StoreHeaderProps) {
  const router = useRouter();
  const { cartCount, wishlistIds, user, setIsCartOpen } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedCat, setExpandedCat] = useState<string | null>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    if (q) {
      router.push(`/search?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/shop");
    }
  };

  const dynamicCatLinks =
    categories.length > 0
      ? categories.slice(0, 4).map((c) => ({
          label: c.name.replace(/\s+Collection$/i, "").trim() || c.name,
          href: `/category/${c.slug}`,
        }))
      : [
          { label: "Boys", href: "/boys" },
          { label: "Girls", href: "/girls" },
          { label: "Baby", href: "/baby" },
        ];

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Shop All", href: "/shop" },
    ...dynamicCatLinks,
    { label: "New Arrivals", href: "/new-arrivals" },
    { label: "Collections", href: "/collections" },
    { label: "Sale", href: "/sale" },
  ];

  return (
    <>
      {announcementEnabled && announcementText && (
        <div className="bg-[var(--ll-charcoal)] text-[var(--ll-ivory)] text-[11px] sm:text-xs tracking-[0.08em] uppercase text-center py-2 px-4 pt-safe">
          <p className="truncate font-medium">{announcementText}</p>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[var(--ll-beige)]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
          {/* Mobile menu button (44x44 accessible tap target) */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="w-11 h-11 -ml-2 flex items-center justify-center rounded-full text-[var(--ll-charcoal)] hover:bg-[var(--ll-ivory)] active:scale-95 transition"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search store"
              className="w-11 h-11 flex items-center justify-center rounded-full text-[var(--ll-charcoal)] hover:bg-[var(--ll-ivory)] active:scale-95 transition sm:hidden"
            >
              <Search className="w-5 h-5" />
            </button>
          </div>

          {/* Brand Logo */}
          <Link
            href="/"
            className="flex items-center shrink-0 focus:outline-none py-1"
          >
            <BrandLogo
              brandName={brandName}
              tagline={tagline}
              logoUrl={logoUrl}
              size="md"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-6 text-[13px] tracking-[0.04em] font-medium text-[var(--ll-charcoal)]"
          >
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`py-2 transition-colors hover:text-[#7A6A5C] ${
                  link.href === "/sale" ? "text-[#A85D4E]" : ""
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Action Icons + Desktop Search */}
          <div className="flex items-center gap-1 sm:gap-2">
            <form
              onSubmit={handleSearch}
              className="hidden md:flex items-center bg-[var(--ll-ivory)] border border-[var(--ll-beige)] rounded-full px-3.5 py-1.5 w-48 xl:w-60 focus-within:border-[var(--ll-charcoal)] transition"
            >
              <Search className="w-4 h-4 text-[#7A6A5C] shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search outfits, fabrics..."
                aria-label="Search products"
                className="bg-transparent text-xs w-full pl-2 focus:outline-none placeholder:text-[#8E8377]"
              />
            </form>

            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Toggle search bar"
              className="hidden sm:flex md:hidden w-11 h-11 items-center justify-center rounded-full hover:bg-[var(--ll-ivory)] transition"
            >
              <Search className="w-5 h-5" />
            </button>

            <Link
              href={user ? (user.userType === "ADMIN" ? "/admin" : "/account") : "/login"}
              aria-label={user ? "My account" : "Sign in"}
              className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-[var(--ll-ivory)] transition"
            >
              <User className="w-5 h-5" />
            </Link>

            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative w-11 h-11 flex items-center justify-center rounded-full hover:bg-[var(--ll-ivory)] transition"
            >
              <Heart className="w-5 h-5" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[var(--ll-peach)] text-[var(--ll-charcoal)] text-[10px] font-semibold flex items-center justify-center">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label="Open shopping bag"
              className="relative w-11 h-11 flex items-center justify-center rounded-full hover:bg-[var(--ll-ivory)] transition"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--ll-charcoal)] text-white text-[10px] font-semibold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Expandable Mobile/Tablet Search Bar */}
        {searchOpen && (
          <div className="md:hidden border-t border-[var(--ll-beige)] bg-[var(--ll-ivory)] px-4 py-3">
            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search baby rompers, linen shirts, dresses..."
                className="flex-1 bg-white border border-[var(--ll-beige)] rounded-full px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--ll-charcoal)]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium tracking-wide"
              >
                Search
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Touch Navigation Drawer (Android & iOS friendly) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-[86vw] max-w-sm h-[100dvh] bg-[var(--ll-ivory)] flex flex-col shadow-2xl z-10 pt-safe pb-safe">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--ll-beige)]">
              <BrandLogo brandName={brandName} tagline={tagline} logoUrl={logoUrl} size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="w-11 h-11 flex items-center justify-center rounded-full hover:bg-[var(--ll-beige)]/50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-1">
              <form onSubmit={handleSearch} className="mb-4">
                <div className="flex items-center bg-white border border-[var(--ll-beige)] rounded-full px-3.5 py-2.5">
                  <Search className="w-4 h-4 text-[#7A6A5C]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search kidswear..."
                    className="bg-transparent text-sm w-full pl-2.5 focus:outline-none"
                  />
                </div>
              </form>

              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between min-h-[46px] px-2 text-base font-medium border-b border-[var(--ll-beige)]/50"
                >
                  <span>{link.label}</span>
                  <ChevronRight className="w-4 h-4 text-[#8E8377]" />
                </Link>
              ))}

              <div className="pt-4">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#7A6A5C] font-semibold mb-2 px-2">
                  Browse Categories
                </p>
                {categories.map((cat) => (
                  <div key={cat.id} className="border-b border-[var(--ll-beige)]/40">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCat((prev) => (prev === cat.id ? null : cat.id))
                      }
                      className="w-full flex items-center justify-between min-h-[46px] px-2 text-sm font-medium text-left"
                    >
                      <span>{cat.name}</span>
                      <ChevronRight
                        className={`w-4 h-4 transition-transform ${
                          expandedCat === cat.id ? "rotate-90" : ""
                        }`}
                      />
                    </button>
                    {expandedCat === cat.id && (
                      <div className="pl-4 pb-2 space-y-1">
                        <Link
                          href={`/category/${cat.slug}`}
                          onClick={() => setMobileMenuOpen(false)}
                          className="block py-2 text-sm text-[#7A6A5C] font-medium"
                        >
                          All {cat.name}
                        </Link>
                        {cat.children.map((sub) => (
                          <Link
                            key={sub.id}
                            href={`/category/${sub.slug}`}
                            onClick={() => setMobileMenuOpen(false)}
                            className="block py-2 text-sm text-[var(--ll-charcoal)]/80"
                          >
                            {sub.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-[var(--ll-beige)] bg-white flex items-center justify-between gap-3">
              <Link
                href={user ? "/account" : "/login"}
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-3 rounded-full border border-[var(--ll-charcoal)] text-xs font-medium tracking-wide"
              >
                {user ? `Hi, ${user.name.split(" ")[0]}` : "Sign In / Register"}
              </Link>
              <Link
                href="/track-order"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-3 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium tracking-wide"
              >
                Track Order
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
