import React from "react";
import { StoreShell } from "@/components/layout/StoreShell";
import { getStoreSettings } from "@/lib/store-data";

export const dynamic = "force-dynamic";

export default async function PrivacyPolicyPage() {
  const settings = await getStoreSettings();
  return (
    <StoreShell>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4 text-sm text-[#4B453F] leading-relaxed">
        <h1 className="font-serif text-4xl font-semibold text-[var(--ll-charcoal)]">
          Privacy Policy
        </h1>
        <p>
          {settings.brandName} respects your family’s privacy. Personal details
          (name, email, phone, and shipping address) are used solely to fulfill
          orders, provide delivery updates, and support your account.
        </p>
        <p>
          We never store card numbers or UPI PINs on our servers. All online
          payments are processed through Razorpay’s PCI-DSS compliant checkout.
        </p>
      </div>
    </StoreShell>
  );
}
