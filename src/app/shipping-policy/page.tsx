import React from "react";
import { StoreShell } from "@/components/layout/StoreShell";
import { getStoreSettings } from "@/lib/store-data";
import { formatINR } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ShippingPolicyPage() {
  const settings = await getStoreSettings();
  return (
    <StoreShell>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4 text-sm text-[#4B453F] leading-relaxed">
        <h1 className="font-serif text-4xl font-semibold text-[var(--ll-charcoal)]">
          Shipping Policy
        </h1>
        <p>
          Orders are dispatched within 24–48 business hours from our Mumbai studio.
          Complimentary standard shipping is offered on orders above{" "}
          <strong>{formatINR(settings.freeShippingThreshold)}</strong>; orders below
          this threshold carry a flat shipping fee of{" "}
          <strong>{formatINR(settings.shippingCharge)}</strong>.
        </p>
        <p>
          Express air delivery is available at checkout for major Indian metros.
          Once dispatched, tracking details (AWB / Courier link) are shared via
          email and visible in your Account Orders dashboard.
        </p>
      </div>
    </StoreShell>
  );
}
