import React from "react";
import { StoreShell } from "@/components/layout/StoreShell";
import { getStoreSettings } from "@/lib/store-data";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const settings = await getStoreSettings();
  return (
    <StoreShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-[0.16em] text-[#7A6A5C] font-semibold">
            Our Story
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold">
            Thoughtfully Crafted in India for Little Ones
          </h1>
        </div>
        <div className="aspect-[16/9] rounded-3xl overflow-hidden border border-[var(--ll-beige)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/hero-banner.jpg"
            alt={settings.brandName}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="space-y-4 text-base text-[#4B453F] leading-relaxed">
          {settings.aboutContent ? (
            <p className="whitespace-pre-line">{settings.aboutContent}</p>
          ) : (
            <>
              <p>
                {settings.brandName} was founded in Mumbai with a quiet conviction:
                children’s clothing should feel as serene and enduring as it looks.
                From a newborn’s first organic waffle romper to a teenager’s breathable
                linen overshirt, every silhouette is tailored for Indian weather and
                unrestricted movement.
              </p>
              <p>
                We partner directly with family-run textile workshops in Maharashtra,
                Gujarat, and Tamil Nadu using GOTS-certified organic cottons, double-gauze
                muslins, and pure flax linen, finished with eco-conscious AZO-free dyes
                and smooth French seams.
              </p>
            </>
          )}
        </div>
      </div>
    </StoreShell>
  );
}
