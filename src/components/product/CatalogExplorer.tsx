"use client";

import React, { useCallback, useEffect, useState } from "react";
import { SlidersHorizontal, X, ChevronDown } from "lucide-react";
import { ProductCard, ProductCardData } from "@/components/product/ProductCard";
import { AGE_GROUPS } from "@/lib/format";

interface FilterOptions {
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    children: Array<{ id: string; name: string; slug: string }>;
  }>;
  sizes: Array<{ id: string; name: string; code: string }>;
  colours: Array<{ id: string; name: string; hexCode: string }>;
}

interface CatalogExplorerProps {
  title: string;
  subtitle?: string;
  initialGender?: string;
  initialCategory?: string;
  initialCollection?: string;
  initialOnSale?: boolean;
  initialNewArrivals?: boolean;
  initialAgeGroup?: string;
  initialQuery?: string;
}

export function CatalogExplorer({
  title,
  subtitle,
  initialGender = "",
  initialCategory = "",
  initialCollection = "",
  initialOnSale = false,
  initialNewArrivals = false,
  initialAgeGroup = "",
  initialQuery = "",
}: CatalogExplorerProps) {
  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [options, setOptions] = useState<FilterOptions>({
    categories: [],
    sizes: [],
    colours: [],
  });

  // Active filters
  const [q, setQ] = useState(initialQuery);
  const [gender, setGender] = useState(initialGender);
  const [ageGroup, setAgeGroup] = useState(initialAgeGroup);
  const [category, setCategory] = useState(initialCategory);
  const [collection, setCollection] = useState(initialCollection);
  const [size, setSize] = useState("");
  const [colour, setColour] = useState("");
  const [fabric, setFabric] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStock, setInStock] = useState(false);
  const [onSale, setOnSale] = useState(initialOnSale);
  const [newArrivals, setNewArrivals] = useState(initialNewArrivals);
  const [bestSellers, setBestSellers] = useState(false);
  const [sort, setSort] = useState("featured");

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((data) => {
        setOptions({
          categories: data.categories || [],
          sizes: data.sizes || [],
          colours: data.colours || [],
        });
      })
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(
    async (targetPage = 1, append = false) => {
      setLoading(true);
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (gender) params.set("gender", gender);
      if (ageGroup) params.set("ageGroup", ageGroup);
      if (category) params.set("category", category);
      if (collection) params.set("collection", collection);
      if (size) params.set("size", size);
      if (colour) params.set("colour", colour);
      if (fabric) params.set("fabric", fabric);
      if (maxPrice) params.set("maxPrice", maxPrice);
      if (inStock) params.set("inStock", "true");
      if (onSale) params.set("onSale", "true");
      if (newArrivals) params.set("newArrivals", "true");
      if (bestSellers) params.set("bestSellers", "true");
      params.set("sort", sort);
      params.set("page", String(targetPage));
      params.set("limit", "12");

      try {
        const res = await fetch(`/api/products?${params.toString()}`, {
          cache: "no-store",
        });
        const json = await res.json();
        const nextProducts = json.products || [];
        setProducts((prev) =>
          append ? [...prev, ...nextProducts] : nextProducts
        );
        setTotal(json.pagination?.total || 0);
        setTotalPages(json.pagination?.totalPages || 1);
        setPage(targetPage);
      } finally {
        setLoading(false);
      }
    },
    [
      q,
      gender,
      ageGroup,
      category,
      collection,
      size,
      colour,
      fabric,
      maxPrice,
      inStock,
      onSale,
      newArrivals,
      bestSellers,
      sort,
    ]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchProducts(1, false);
    }, 0);
    return () => clearTimeout(t);
  }, [fetchProducts]);

  const clearAll = () => {
    setQ(initialQuery);
    setGender(initialGender);
    setAgeGroup("");
    setCategory(initialCategory);
    setCollection(initialCollection);
    setSize("");
    setColour("");
    setFabric("");
    setMaxPrice("");
    setInStock(false);
    setOnSale(initialOnSale);
    setNewArrivals(initialNewArrivals);
    setBestSellers(false);
    setSort("featured");
  };

  const filterPanelNode = (
    <div className="space-y-6 text-sm">
      {/* Gender / Department */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.14em] font-semibold text-[#7A6A5C] mb-2.5">
          Shop For
        </h3>
        <div className="flex flex-wrap gap-2">
          {[
            { label: "All", value: "" },
            { label: "Baby", value: "BABY" },
            { label: "Boys", value: "BOYS" },
            { label: "Girls", value: "GIRLS" },
          ].map((g) => (
            <button
              key={g.label}
              type="button"
              onClick={() => setGender(g.value)}
              className={`min-h-[38px] px-3.5 rounded-full text-xs font-medium border transition ${
                gender === g.value
                  ? "bg-[var(--ll-charcoal)] text-white border-[var(--ll-charcoal)]"
                  : "bg-white border-[var(--ll-beige)] hover:border-[var(--ll-charcoal)]"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* Age Group */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.14em] font-semibold text-[#7A6A5C] mb-2.5">
          Age Group
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {AGE_GROUPS.map((ag) => (
            <button
              key={ag}
              type="button"
              onClick={() => setAgeGroup((prev) => (prev === ag ? "" : ag))}
              className={`min-h-[36px] px-3 rounded-full text-xs border transition ${
                ageGroup === ag
                  ? "bg-[var(--ll-charcoal)] text-white border-[var(--ll-charcoal)]"
                  : "bg-white border-[var(--ll-beige)] hover:border-[var(--ll-charcoal)]"
              }`}
            >
              {ag}
            </button>
          ))}
        </div>
      </div>

      {/* Category */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.14em] font-semibold text-[#7A6A5C] mb-2.5">
          Category
        </h3>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full h-11 rounded-xl border border-[var(--ll-beige)] bg-white px-3 text-xs focus:outline-none focus:border-[var(--ll-charcoal)]"
        >
          <option value="">All Categories</option>
          {options.categories.map((c) => (
            <optgroup key={c.id} label={c.name}>
              <option value={c.slug}>All {c.name}</option>
              {c.children.map((sub) => (
                <option key={sub.id} value={sub.slug}>
                  {sub.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* Size */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.14em] font-semibold text-[#7A6A5C] mb-2.5">
          Size
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {options.sizes.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSize((prev) => (prev === s.code ? "" : s.code))}
              className={`min-h-[36px] px-3 rounded-full text-xs border transition ${
                size === s.code
                  ? "bg-[var(--ll-charcoal)] text-white border-[var(--ll-charcoal)]"
                  : "bg-white border-[var(--ll-beige)]"
              }`}
            >
              {s.code}
            </button>
          ))}
        </div>
      </div>

      {/* Colour */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.14em] font-semibold text-[#7A6A5C] mb-2.5">
          Colour
        </h3>
        <div className="flex flex-wrap gap-2">
          {options.colours.map((c) => (
            <button
              key={c.id}
              type="button"
              title={c.name}
              onClick={() =>
                setColour((prev) => (prev === c.name ? "" : c.name))
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs border transition ${
                colour === c.name
                  ? "border-[var(--ll-charcoal)] bg-[var(--ll-ivory)] font-medium"
                  : "border-[var(--ll-beige)] bg-white"
              }`}
            >
              <span
                className="w-3.5 h-3.5 rounded-full border border-black/10"
                style={{ backgroundColor: c.hexCode }}
              />
              <span>{c.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.14em] font-semibold text-[#7A6A5C] mb-2.5">
          Price Ceiling
        </h3>
        <select
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          className="w-full h-11 rounded-xl border border-[var(--ll-beige)] bg-white px-3 text-xs focus:outline-none"
        >
          <option value="">Any Price</option>
          <option value="1000">Under ₹1,000</option>
          <option value="1500">Under ₹1,500</option>
          <option value="2500">Under ₹2,500</option>
          <option value="4000">Under ₹4,000</option>
        </select>
      </div>

      {/* Fabric */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.14em] font-semibold text-[#7A6A5C] mb-2.5">
          Fabric
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {["Cotton", "Muslin", "Linen", "Silk", "Tulle"].map((fab) => (
            <button
              key={fab}
              type="button"
              onClick={() => setFabric((prev) => (prev === fab ? "" : fab))}
              className={`min-h-[36px] px-3 rounded-full text-xs border ${
                fabric === fab
                  ? "bg-[var(--ll-charcoal)] text-white border-[var(--ll-charcoal)]"
                  : "bg-white border-[var(--ll-beige)]"
              }`}
            >
              {fab}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Toggles */}
      <div className="space-y-2.5 pt-2 border-t border-[var(--ll-beige)]">
        {[
          { label: "In Stock Only", checked: inStock, set: setInStock },
          { label: "On Sale / Discounted", checked: onSale, set: setOnSale },
          { label: "New Arrivals", checked: newArrivals, set: setNewArrivals },
          { label: "Best Sellers", checked: bestSellers, set: setBestSellers },
        ].map((t) => (
          <label
            key={t.label}
            className="flex items-center gap-3 cursor-pointer min-h-[36px] text-xs font-medium"
          >
            <input
              type="checkbox"
              checked={t.checked}
              onChange={(e) => t.set(e.target.checked)}
              className="w-4 h-4 accent-[var(--ll-charcoal)] rounded"
            />
            <span>{t.label}</span>
          </label>
        ))}
      </div>

      <button
        type="button"
        onClick={clearAll}
        className="w-full h-11 rounded-full border border-[var(--ll-charcoal)] text-xs font-medium hover:bg-[var(--ll-ivory)] transition"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Page Header */}
      <div className="pb-6 mb-6 border-b border-[var(--ll-beige)] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm text-[#6B635B] mt-2 max-w-2xl">{subtitle}</p>
          )}
          <p className="text-xs text-[#7A6A5C] mt-2">
            Showing {products.length} of {total} curated styles
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden h-11 px-4 rounded-full border border-[var(--ll-beige)] bg-[var(--ll-ivory)] text-xs font-medium inline-flex items-center gap-2"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </button>

          <div className="relative">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort products"
              className="appearance-none h-11 pl-4 pr-9 rounded-full border border-[var(--ll-beige)] bg-white text-xs font-medium focus:outline-none focus:border-[var(--ll-charcoal)]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="popularity">Sort: Popularity</option>
              <option value="rating">Sort: Customer Rating</option>
            </select>
            <ChevronDown className="w-4 h-4 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#7A6A5C]" />
          </div>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 bg-[var(--ll-ivory)]/60 rounded-2xl p-5 border border-[var(--ll-beige)]">
            {filterPanelNode}
          </div>
        </aside>

        <div className="lg:col-span-9">
          {loading && products.length === 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="space-y-3 animate-pulse">
                  <div className="aspect-[4/5] rounded-2xl bg-[var(--ll-ivory)]" />
                  <div className="h-4 bg-[var(--ll-ivory)] rounded w-3/4" />
                  <div className="h-4 bg-[var(--ll-ivory)] rounded w-1/3" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-3xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] p-10 text-center space-y-4">
              <p className="font-serif text-2xl font-medium">
                No pieces match your current filters
              </p>
              <p className="text-sm text-[#6B635B]">
                Try clearing a size, colour, or age filter to discover more styles.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="px-6 py-3 rounded-full bg-[var(--ll-charcoal)] text-white text-xs font-medium"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {page < totalPages && (
                <div className="mt-10 text-center">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => fetchProducts(page + 1, true)}
                    className="h-12 px-8 rounded-full border border-[var(--ll-charcoal)] text-xs sm:text-sm font-medium hover:bg-[var(--ll-charcoal)] hover:text-white transition"
                  >
                    {loading ? "Loading..." : "Load More Styles"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Touch Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-[88vw] max-w-sm h-[100dvh] bg-[var(--ll-ivory)] flex flex-col pt-safe pb-safe">
            <div className="px-5 py-4 bg-white border-b border-[var(--ll-beige)] flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold">Refine Styles</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-10 h-10 rounded-full flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {filterPanelNode}
            </div>
            <div className="p-4 bg-white border-t border-[var(--ll-beige)]">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full h-12 rounded-full bg-[var(--ll-charcoal)] text-white text-sm font-medium"
              >
                Show {total} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
