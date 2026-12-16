import React from "react";
import { StoreShell } from "@/components/layout/StoreShell";
import { getStoreSettings } from "@/lib/store-data";

export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const settings = await getStoreSettings();
  return (
    <StoreShell>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4 text-sm text-[#4B453F] leading-relaxed">
        <h1 className="font-serif text-4xl font-semibold text-[var(--ll-charcoal)]">
          Terms of Service
        </h1>
        <p>
          By placing an order with {settings.brandName}, you agree to provide
          accurate Indian shipping and contact information. All prices are listed
          in Indian Rupees (INR ₹) and include applicable GST.
        </p>
        <p>
          All disputes are subject to the jurisdiction of courts in Mumbai,
          Maharashtra, India.
        </p>
      </div>
    </StoreShell>
  );
}
