import React from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck, Sparkles, Leaf, Star } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/store-data";
import { StoreShell } from "@/components/layout/StoreShell";
import { ProductCard } from "@/components/product/ProductCard";
import { HeroCarousel } from "@/components/home/HeroCarousel";

export const dynamic = "force-dynamic";

async function safeQuery<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return fallback;
  }
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

export default async function HomePage() {
  const [settings, banners, storeCategories, clothingProducts, bestSellers, approvedReviews] =
    await Promise.all([
      getStoreSettings(),
      safeQuery(
        () =>
          prisma.banner.findMany({
            where: { isActive: true },
            orderBy: { sortOrder: "asc" },
          }),
        []
      ),
      safeQuery(
        () =>
          prisma.category.findMany({
            where: { isActive: true, parentId: null, isCollection: false },
            orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
          }),
        []
      ),
      safeQuery(
        () =>
          prisma.product.findMany({
            where: { status: "PUBLISHED" },
            take: 8,
            orderBy: [
              { isFeatured: "desc" },
              { isNewArrival: "desc" },
              { createdAt: "desc" },
            ],
            include: {
              images: { orderBy: { sortOrder: "asc" } },
              variants: {
                where: { isActive: true },
                include: { size: true, colour: true, inventory: true },
              },
            },
          }),
        []
      ),
      safeQuery(
        () =>
          prisma.product.findMany({
            where: { status: "PUBLISHED", isBestSeller: true },
            take: 4,
            orderBy: { popularityScore: "desc" },
            include: {
              images: { orderBy: { sortOrder: "asc" } },
              variants: {
                where: { isActive: true },
                include: { size: true, colour: true, inventory: true },
              },
            },
          }),
        []
      ),
      safeQuery(
        () =>
          prisma.review.findMany({
            where: { status: "APPROVED" },
            take: 3,
            orderBy: { createdAt: "desc" },
            include: {
              user: { select: { name: true } },
              product: { select: { name: true, slug: true } },
            },
          }),
        []
      ),
    ]);

  const sections = (settings.homepageSections || {}) as Record<string, boolean>;
  const show = (key: string) => sections[key] !== false;

  const heroBanners = banners.filter((b) => b.placement === "HERO");
  const promoBanner = banners.find((b) => b.placement === "PROMO");
  const instagramBanners = banners.filter((b) => b.placement === "INSTAGRAM");

  const ageCards = [
    { label: "0–6 Months", slug: "0-6 Months", sub: "Newborn Snuggles" },
    { label: "6–12 Months", slug: "6-12 Months", sub: "First Crawls" },
    { label: "12–24 Months", slug: "12-24 Months", sub: "First Steps" },
    { label: "2–4 Years", slug: "2-4 Years", sub: "Toddler Play" },
    { label: "5–8 Years", slug: "5-8 Years", sub: "Curious Minds" },
    { label: "9–12 Years", slug: "9-12 Years", sub: "Junior Style" },
    { label: "13–16 Years", slug: "13-16 Years", sub: "Teen Capsule" },
  ];

  const featuredCollections = [
    {
      name: "Casual Wear",
      href: "/collections?collection=casual-wear",
      image: "/images/prod-coord-set.jpg",
      desc: "Relaxed organic cottons for effortless everyday movement",
    },
    {
      name: "Party Wear",
      href: "/collections?collection=party-wear",
      image: "/images/prod-party-dress.jpg",
      desc: "Velvet, tulle & satin silhouettes for memorable birthdays",
    },
    {
      name: "Festive Collection",
      href: "/collections?collection=festive-wear",
      image: "/images/prod-festive-kurta.jpg",
      desc: "Handcrafted silk-cotton kurtas & heirloom celebration wear",
    },
    {
      name: "Everyday Essentials",
      href: "/collections?collection=everyday-essentials",
      image: "/images/prod-boys-tee.jpg",
      desc: "Combed cotton staples pre-washed for zero skin irritation",
    },
    {
      name: "Winter Collection",
      href: "/collections?collection=winter-collection",
      image: "/images/prod-baby-romper.jpg",
      desc: "Warm waffle knits & French terry layers for cooler evenings",
    },
  ];

  const defaultCategoryCards = [
    {
      title: "Baby Collection",
      sub: "0–24 Months • Muslin & Knits",
      href: "/baby",
      image: "/images/cat-baby.jpg",
    },
    {
      title: "Boys Collection",
      sub: "2–16 Years • Linen & Combed Cotton",
      href: "/boys",
      image: "/images/cat-boys.jpg",
    },
    {
      title: "Girls Collection",
      sub: "2–16 Years • Dresses & Blouses",
      href: "/girls",
      image: "/images/cat-girls.jpg",
    },
  ];

  const categoryCards =
    storeCategories.length > 0
      ? storeCategories.map((cat) => ({
          title: cat.name,
          sub: cat.description || "Curated Kidswear Collection",
          href: `/category/${cat.slug}`,
          image: cat.imageUrl || "/images/cat-baby.jpg",
        }))
      : defaultCategoryCards;

  const defaultStoryCopy = `Born in Mumbai, ${settings.brandName} partners with ethical Indian textile ateliers to weave breathable organic muslin, combed cotton, and pure flax linen. Every button is double-stitched, every seam is French-finished, and every garment is pre-washed for zero irritation.`;
  const storyCopy = settings.aboutContent?.trim() || defaultStoryCopy;

  return (
    <StoreShell>
      {/* Hero Banner Auto-Sliding Carousel (4s interval) */}
      {show("heroBanner") && (
        <HeroCarousel
          intervalMs={4000}
          slides={
            heroBanners.length > 0
              ? heroBanners
              : [
                  {
                    id: "default-hero-1",
                    title: "Special Occasion Looks",
                    subtitle: "Charming outfits for birthdays, parties and celebrations.",
                    ctaText: "Shop Occasion Wear",
                    ctaLink: "/collections?collection=party-wear",
                    imageUrl: "/images/banners/banner-occasion.jpg",
                  },
                  {
                    id: "default-hero-2",
                    title: "Collections for Every Little Style",
                    subtitle: "Explore Girls, Boys, Baby & Accessories.",
                    ctaText: "Shop by Category",
                    ctaLink: "/shop",
                    imageUrl: "/images/banners/banner-collections.jpg",
                  },
                  {
                    id: "default-hero-3",
                    title: "The Latest Looks for Little Ones",
                    subtitle: "Fresh styles, new colours, new favourites.",
                    ctaText: "Shop New Arrivals",
                    ctaLink: "/new-arrivals",
                    imageUrl: "/images/banners/banner-new-arrivals.jpg",
                  },
                  {
                    id: "default-hero-4",
                    title: "Style from Korea",
                    subtitle: "Imported fashion for little trendsetters.",
                    ctaText: "Explore the Collection",
                    ctaLink: "/collections",
                    imageUrl: "/images/banners/banner-korea.jpg",
                  },
                  {
                    id: "default-hero-5",
                    title: "Imported Kidswear",
                    subtitle: "Handpicked styles from around the world.",
                    ctaText: "Explore Imported Collection",
                    ctaLink: "/collections",
                    imageUrl: "/images/banners/banner-imported.jpg",
                  },
                  {
                    id: "default-hero-6",
                    title: "Everyday Essentials",
                    subtitle: "Comfortable, stylish and made for daily adventures.",
                    ctaText: "Shop Essentials",
                    ctaLink: "/collections?collection=everyday-essentials",
                    imageUrl: "/images/banners/banner-essentials.jpg",
                  },
                ]
          }
        />
      )}

      {/* 1. Shop by Category */}
      {show("shopByCategory") && (
        <section className="py-14 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between mb-8 sm:mb-10">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#7A6A5C] font-semibold">
                  Curated Wardrobes
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold mt-1">
                  Shop by Category
                </h2>
              </div>
              <Link
                href="/shop"
                className="text-xs sm:text-sm font-medium underline underline-offset-4 hover:opacity-70"
              >
                Shop All
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-7">
              {categoryCards.map((cat) => (
                <Link
                  key={cat.href}
                  href={cat.href}
                  className="group relative aspect-[4/5] rounded-3xl overflow-hidden bg-[var(--ll-ivory)] border border-[var(--ll-beige)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cat.image}
                    alt={cat.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                  <div className="absolute inset-x-6 bottom-6 text-white">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-white/85">
                      {cat.sub}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <h3 className="font-serif text-2xl sm:text-3xl font-semibold">
                        {cat.title}
                      </h3>
                      <span className="w-10 h-10 rounded-full bg-white/90 text-[var(--ll-charcoal)] flex items-center justify-center group-hover:translate-x-1 transition">
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 2. Featured Collections (placed right before Clothing Products) */}
      {show("featuredCollections") && (
        <section className="py-14 sm:py-20 bg-[var(--ll-ivory)] border-y border-[var(--ll-beige)]/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-xl mx-auto mb-10">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#7A6A5C] font-semibold">
                Seasonal & Occasion Edits
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold mt-1">
                Featured Collections
              </h2>
            </div>

            <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2 lg:grid lg:grid-cols-5">
              {featuredCollections.map((col) => (
                <Link
                  key={col.name}
                  href={col.href}
                  className="group min-w-[220px] lg:min-w-0 bg-white rounded-2xl overflow-hidden border border-[var(--ll-beige)] flex flex-col"
                >
                  <div className="aspect-square bg-[var(--ll-ivory)] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={col.image}
                      alt={col.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-serif text-xl font-semibold">
                        {col.name}
                      </h3>
                      <p className="text-xs text-[#6B635B] mt-1 line-clamp-2">
                        {col.desc}
                      </p>
                    </div>
                    <span className="mt-3 text-xs font-medium inline-flex items-center gap-1 group-hover:gap-2 transition-all">
                      Shop Edit <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. Clothing Products with Prices */}
      {show("newArrivals") && clothingProducts.length > 0 && (
        <section className="py-14 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between mb-8 sm:mb-10">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#7A6A5C] font-semibold">
                  Curated Clothing Collection
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold mt-1">
                  Shop Our Styles
                </h2>
              </div>
              <Link
                href="/shop"
                className="px-5 py-2.5 rounded-full border border-[var(--ll-charcoal)] text-xs font-medium hover:bg-[var(--ll-charcoal)] hover:text-white transition"
              >
                View All Products
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
              {clothingProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Bestsellers */}
      {show("bestSellers") && bestSellers.length > 0 && (
        <section className="py-14 sm:py-20 bg-[var(--ll-ivory)]/55 border-t border-[var(--ll-beige)]/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between mb-8 sm:mb-10">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#7A6A5C] font-semibold">
                  Loved by Parents
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold mt-1">
                  Bestsellers
                </h2>
              </div>
              <Link
                href="/shop?sort=popularity"
                className="px-5 py-2.5 rounded-full border border-[var(--ll-charcoal)] text-xs font-medium hover:bg-[var(--ll-charcoal)] hover:text-white transition"
              >
                Explore All
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
              {bestSellers.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. Shop by Age */}
      {show("shopByAge") && (
        <section className="py-12 sm:py-16 bg-[var(--ll-ivory)] border-y border-[var(--ll-beige)]/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-xl mx-auto mb-8">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#7A6A5C] font-semibold">
                Tailored For Every Stage
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold mt-1">
                Shop by Age
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {ageCards.map((age) => (
                <Link
                  key={age.slug}
                  href={`/shop?ageGroup=${encodeURIComponent(age.slug)}`}
                  className="bg-white rounded-2xl p-4 border border-[var(--ll-beige)] text-center hover:border-[var(--ll-charcoal)] hover:-translate-y-0.5 transition flex flex-col justify-center min-h-[88px] shadow-2xs"
                >
                  <span className="font-serif text-lg font-semibold text-[var(--ll-charcoal)]">
                    {age.label}
                  </span>
                  <span className="text-[11px] text-[#7A6A5C] mt-0.5">
                    {age.sub}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Festive & Celebration Edit (Promotional Section towards the end) */}
      {show("promotionalSection") && (
        <section className="py-12 sm:py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl bg-[var(--ll-beige)]/65 border border-[var(--ll-beige)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center">
              <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 space-y-4">
                <span className="inline-block px-3.5 py-1 rounded-full bg-[var(--ll-peach)] text-[11px] uppercase tracking-[0.15em] font-semibold">
                  {promoBanner?.badgeText || "LIMITED EDITION"}
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight">
                  {promoBanner?.title || "Festive & Celebration Edit — Save up to 20%"}
                </h2>
                <p className="text-sm sm:text-base text-[#5E5750] max-w-xl">
                  {promoBanner?.subtitle ||
                    "Use code WELCOME10 for 10% off orders above ₹1,499, plus complimentary shipping above ₹1,999."}
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href={promoBanner?.ctaLink || "/collections?collection=festive-wear"}
                    className="h-11 px-6 rounded-full bg-[var(--ll-charcoal)] text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center hover:bg-black transition"
                  >
                    {promoBanner?.ctaText || "Explore Festive Wear"}
                  </Link>
                  <Link
                    href={promoBanner?.secondaryCtaLink || "/sale"}
                    className="h-11 px-6 rounded-full bg-white border border-[var(--ll-charcoal)]/30 text-xs sm:text-sm font-medium inline-flex items-center justify-center hover:border-[var(--ll-charcoal)] transition"
                  >
                    {promoBanner?.secondaryCtaText || "Shop Sale"}
                  </Link>
                </div>
              </div>
              <div className="lg:col-span-5 h-64 sm:h-80 lg:h-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={promoBanner?.imageUrl || "/images/prod-festive-kurta.jpg"}
                  alt={promoBanner?.title || "Festive Kidswear Offer"}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Brand Story / Our Story (Dynamically Editable from Admin Panel) */}
      {show("brandStory") && (
        <section className="py-16 sm:py-24 bg-[var(--ll-ivory)]/45 border-t border-[var(--ll-beige)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-5">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A6A5C] font-semibold">
                  Our Story
                </p>
                <h2 className="font-serif text-3xl sm:text-5xl font-semibold leading-tight">
                  Designed for Delicate Skin & Childhood Wonder
                </h2>
                <p className="text-sm sm:text-base text-[#5E5750] leading-relaxed whitespace-pre-line">
                  {storyCopy}
                </p>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4"
                >
                  Read Our Craft Story <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  {
                    icon: Leaf,
                    title: "Organic Fibres",
                    text: "GOTS-certified cottons & breathable natural dyes safe for newborns.",
                  },
                  {
                    icon: Sparkles,
                    title: "Heirloom Craft",
                    text: "Thoughtful seams, wooden & pearl-shell closures built to be passed down.",
                  },
                  {
                    icon: ShieldCheck,
                    title: "Easy Returns",
                    text: `${settings.returnPolicyDays}-day hassle-free exchanges across India.`,
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="p-6 rounded-2xl bg-white border border-[var(--ll-beige)] space-y-3"
                  >
                    <item.icon className="w-6 h-6 text-[#6D7B64]" />
                    <h3 className="font-serif text-xl font-semibold">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#6B635B] leading-relaxed">
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Customer Reviews (Strictly real DB-verified reviews; never fabricated) */}
      {show("customerReviews") && (
        <section className="py-14 sm:py-20 bg-white border-t border-[var(--ll-beige)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-xl mx-auto mb-10">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#7A6A5C] font-semibold">
                Verified Parent Voices
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold mt-1">
                Customer Reviews
              </h2>
            </div>

            {approvedReviews.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {approvedReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="bg-[var(--ll-ivory)]/50 rounded-2xl p-6 border border-[var(--ll-beige)] space-y-3"
                  >
                    <div className="flex items-center gap-1">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="w-4 h-4 fill-[#D4A359] text-[#D4A359]"
                        />
                      ))}
                    </div>
                    {rev.title && (
                      <h3 className="font-medium text-sm">{rev.title}</h3>
                    )}
                    <p className="text-sm text-[#5E5750] leading-relaxed">
                      “{rev.comment}”
                    </p>
                    <div className="pt-2 border-t border-[var(--ll-beige)]/60 flex items-center justify-between text-xs text-[#7A6A5C]">
                      <span>
                        {rev.user.name}
                        {rev.isVerifiedPurchase ? " • Verified Buyer" : ""}
                      </span>
                      <Link
                        href={`/product/${rev.product.slug}`}
                        className="underline"
                      >
                        {rev.product.name}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-[var(--ll-ivory)]/50 rounded-2xl p-8 border border-[var(--ll-beige)] text-center max-w-2xl mx-auto space-y-2">
                <p className="font-serif text-2xl font-medium">
                  Only Verified Customer Reviews Appear Here
                </p>
                <p className="text-sm text-[#6B635B]">
                  No sample or synthetic reviews are fabricated. After placing an
                  order, customers can leave verified reviews on any product page,
                  which appear here once approved in Admin.
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Community Lookbook */}
      {show("instagramGallery") && instagramBanners.length > 0 && (
        <section className="py-14 sm:py-20 bg-[var(--ll-ivory)] border-t border-[var(--ll-beige)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-2">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#7A6A5C] font-semibold">
                  Community Lookbook
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold mt-1">
                  Styled by Families
                </h2>
              </div>
              <span className="text-xs text-[#6B635B]">
                Tag @avixo.in • Managed via Admin Banners
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
              {instagramBanners.map((item) => (
                <Link
                  key={item.id}
                  href={item.ctaLink || "/shop"}
                  className="group relative aspect-square rounded-2xl overflow-hidden bg-white border border-[var(--ll-beige)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.imageUrl}
                    alt={item.subtitle || "AVIXO Lookbook"}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-end p-4">
                    <span className="text-white text-xs font-medium">
                      {item.subtitle || item.ctaText || "Shop Look"}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </StoreShell>
  );
}
