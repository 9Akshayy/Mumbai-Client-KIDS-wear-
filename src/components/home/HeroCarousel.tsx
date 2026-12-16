"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface HeroSlideItem {
  id: string;
  title: string;
  subtitle: string | null;
  ctaText: string | null;
  ctaLink: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
}

interface HeroCarouselProps {
  slides: HeroSlideItem[];
  intervalMs?: number;
}

export function HeroCarousel({ slides, intervalMs = 4000 }: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = slides.length;

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = setInterval(goNext, intervalMs);
    return () => clearInterval(timer);
  }, [count, paused, intervalMs, goNext]);

  if (count === 0) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    if (startX !== null && endX !== null) {
      const diff = startX - endX;
      if (Math.abs(diff) > 40) {
        if (diff > 0) goNext();
        else goPrev();
      }
    }
    touchStartX.current = null;
    setPaused(false);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured Promotions"
      className="relative bg-[var(--ll-ivory)] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-5 sm:pb-7">
        <div
          className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-[var(--ll-beige)] shadow-sm bg-[#FAF4EB]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Sliding Track — object-contain inside 3.08:1 frame ensures zero cropping */}
          <div
            className="flex transition-transform duration-700 ease-out"
            style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          >
            {slides.map((slide, idx) => (
              <Link
                key={slide.id}
                href={slide.ctaLink || "/shop"}
                aria-label={slide.title}
                className="w-full shrink-0 aspect-[3.08/1] bg-[#FAF4EB] flex items-center justify-center focus:outline-none"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slide.imageUrl}
                  alt={slide.title}
                  loading={idx === 0 ? "eager" : "lazy"}
                  className={`${
                    slide.mobileImageUrl ? "hidden sm:block" : "block"
                  } w-full h-full object-contain object-center select-none`}
                />
                {slide.mobileImageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={slide.mobileImageUrl}
                    alt={slide.title}
                    loading={idx === 0 ? "eager" : "lazy"}
                    className="sm:hidden w-full h-full object-contain object-center block select-none"
                  />
                )}
              </Link>
            ))}
          </div>

          {/* Left / Right Controls */}
          {count > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous banner"
                className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/85 backdrop-blur-xs border border-[var(--ll-beige)] text-[var(--ll-charcoal)] items-center justify-center shadow-sm hover:bg-white transition active:scale-95"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next banner"
                className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/85 backdrop-blur-xs border border-[var(--ll-beige)] text-[var(--ll-charcoal)] items-center justify-center shadow-sm hover:bg-white transition active:scale-95"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        {/* Slide Indicators positioned cleanly below the banner so artwork/buttons stay unobstructed */}
        {count > 1 && (
          <div className="mt-3 flex items-center justify-center gap-2">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Go to slide ${idx + 1}: ${s.title}`}
                aria-current={idx === activeIndex ? "true" : undefined}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  idx === activeIndex
                    ? "w-7 bg-[var(--ll-charcoal)]"
                    : "w-2.5 bg-[var(--ll-charcoal)]/25 hover:bg-[var(--ll-charcoal)]/55"
                }`}
              />
            ))}
          </div>
        )}

        {/* Quick Department CTAs underneath */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <Link
            href="/boys"
            className="h-10 sm:h-11 px-5 sm:px-6 rounded-full bg-[var(--ll-charcoal)] text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center hover:bg-black active:scale-98 transition"
          >
            Shop Boys
          </Link>
          <Link
            href="/girls"
            className="h-10 sm:h-11 px-5 sm:px-6 rounded-full bg-[var(--ll-peach)]/80 text-[var(--ll-charcoal)] text-xs sm:text-sm font-medium inline-flex items-center justify-center hover:bg-[var(--ll-peach)] active:scale-98 transition"
          >
            Shop Girls
          </Link>
          <Link
            href="/collections"
            className="h-10 sm:h-11 px-5 sm:px-6 rounded-full border border-[var(--ll-charcoal)]/30 bg-white text-[var(--ll-charcoal)] text-xs sm:text-sm font-medium inline-flex items-center justify-center hover:border-[var(--ll-charcoal)] active:scale-98 transition"
          >
            Shop Collection
          </Link>
        </div>
      </div>
    </section>
  );
}
