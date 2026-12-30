import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/layout/BrandLogo";

interface StoreFooterProps {
  brandName: string;
  tagline?: string;
  contactEmail: string;
  contactPhone: string;
  storeAddress: string;
  categories?: Array<{ id: string; name: string; slug: string }>;
  socialLinks?: {
    instagram?: string;
    pinterest?: string;
    whatsapp?: string;
  } | null;
}

export function StoreFooter({
  brandName,
  tagline,
  contactEmail,
  contactPhone,
  storeAddress,
  categories = [],
  socialLinks,
}: StoreFooterProps) {
  return (
    <footer className="bg-[var(--ll-ivory)] border-t border-[var(--ll-beige)] text-[var(--ll-charcoal)] pb-20 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Info */}
          <div className="space-y-4">
            <Link href="/" className="inline-block">
              <BrandLogo
                brandName={brandName}
                tagline={tagline || "Little Style. Big Smiles."}
                size="md"
              />
            </Link>
            <p className="text-sm text-[#5E5750] leading-relaxed">
              Thoughtfully crafted organic fashion for newborns to 16 years across India.
            </p>
            <div className="text-xs text-[#6B635B] space-y-1">
              <p>{storeAddress}</p>
              <p>
                <a href={`mailto:${contactEmail}`} className="underline underline-offset-2">
                  {contactEmail}
                </a>
              </p>
              <p>{contactPhone}</p>
            </div>
            <div className="flex items-center gap-4 pt-1 text-xs uppercase tracking-[0.1em] font-medium">
              {socialLinks?.instagram && (
                <a
                  href={socialLinks.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:opacity-70"
                >
                  Instagram
                </a>
              )}
              {socialLinks?.pinterest && (
                <a
                  href={socialLinks.pinterest}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:opacity-70"
                >
                  Pinterest
                </a>
              )}
            </div>
          </div>

          {/* Shopping Categories */}
          <div>
            <h3 className="text-xs uppercase tracking-[0.14em] font-semibold mb-4 text-[#7A6A5C]">
              Shop Collections
            </h3>
            <ul className="space-y-2.5 text-sm">
              {categories.length > 0 ? (
                categories.map((cat) => (
                  <li key={cat.id}>
                    <Link href={`/category/${cat.slug}`} className="hover:underline">
                      {cat.name}
                    </Link>
                  </li>
                ))
              ) : (
                <>
                  <li><Link href="/baby" className="hover:underline">Baby Collection (0–24M)</Link></li>
                  <li><Link href="/boys" className="hover:underline">Boys Collection (2–16Y)</Link></li>
                  <li><Link href="/girls" className="hover:underline">Girls Collection (2–16Y)</Link></li>
                </>
              )}
              <li><Link href="/new-arrivals" className="hover:underline">New Arrivals</Link></li>
              <li><Link href="/collections?collection=festive-wear" className="hover:underline">Festive & Ethnic Wear</Link></li>
              <li><Link href="/sale" className="hover:underline">Seasonal Sale</Link></li>
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h3 className="text-xs uppercase tracking-[0.14em] font-semibold mb-4 text-[#7A6A5C]">
              Customer Care
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/track-order" className="hover:underline">Track Your Order</Link></li>
              <li><Link href="/size-guide" className="hover:underline">Age & Size Guide</Link></li>
              <li><Link href="/account/orders" className="hover:underline">Returns & Exchanges</Link></li>
              <li><Link href="/faq" className="hover:underline">Frequently Asked Questions</Link></li>
              <li><Link href="/about" className="hover:underline">Our Story & Fabrics</Link></li>
              <li><Link href="/contact" className="hover:underline">Contact Mumbai Studio</Link></li>
            </ul>
          </div>

          {/* Policies & Payments */}
          <div>
            <h3 className="text-xs uppercase tracking-[0.14em] font-semibold mb-4 text-[#7A6A5C]">
              Policies & Payments
            </h3>
            <ul className="space-y-2.5 text-sm mb-6">
              <li><Link href="/shipping-policy" className="hover:underline">Shipping Policy</Link></li>
              <li><Link href="/return-policy" className="hover:underline">Return & Refund Policy</Link></li>
              <li><Link href="/privacy-policy" className="hover:underline">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:underline">Terms of Service</Link></li>
            </ul>
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.1em] text-[#7A6A5C] font-semibold">
                Accepted in India (INR ₹)
              </p>
              <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
                {["UPI", "Razorpay", "Visa", "Mastercard", "RuPay", "NetBanking", "COD"].map(
                  (m) => (
                    <span
                      key={m}
                      className="px-2.5 py-1 rounded bg-white border border-[var(--ll-beige)]"
                    >
                      {m}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[var(--ll-beige)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6B635B]">
          <p>
            © {new Date().getFullYear()} {brandName}. Crafted for families across India.
          </p>
          <p>Prices inclusive of applicable Indian GST.</p>
        </div>
      </div>
    </footer>
  );
}
