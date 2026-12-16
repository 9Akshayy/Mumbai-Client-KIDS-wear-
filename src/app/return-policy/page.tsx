import React from "react";
import { StoreShell } from "@/components/layout/StoreShell";
import { getStoreSettings } from "@/lib/store-data";

export const dynamic = "force-dynamic";

export default async function ReturnPolicyPage() {
  const settings = await getStoreSettings();
  return (
    <StoreShell>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4 text-sm text-[#4B453F] leading-relaxed">
        <h1 className="font-serif text-4xl font-semibold text-[var(--ll-charcoal)]">
          Return & Exchange Policy
        </h1>
        <p>
          We gladly accept returns and size exchanges within{" "}
          <strong>{settings.returnPolicyDays} days</strong> of delivery, provided
          garments are unworn, unwashed, and have all original tags intact.
        </p>
        <p>
          Prepaid order refunds are issued back to the original payment method via
          Razorpay within 5–7 business days of quality inspection. COD refunds are
          settled via UPI or bank transfer.
        </p>
      </div>
    </StoreShell>
  );
}
