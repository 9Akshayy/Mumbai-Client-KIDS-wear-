import React from "react";
import { StoreShell } from "@/components/layout/StoreShell";

export const dynamic = "force-dynamic";

export default function FaqPage() {
  const faqs = [
    {
      q: "Are your fabrics pre-washed and safe for newborn skin?",
      a: "Yes. All our organic cotton, muslin, and linen pieces are bio-washed with gentle plant-based softeners and AZO-free dyes.",
    },
    {
      q: "Do you offer Cash on Delivery (COD) across India?",
      a: "Yes, COD is available across serviceable Indian PIN codes with a small handling fee configured in checkout.",
    },
    {
      q: "How long does delivery take?",
      a: "Metro cities receive parcels in 2–4 business days; other Indian pin codes take 4–6 business days.",
    },
    {
      q: "How do I exchange a size?",
      a: "Visit My Account → Orders, select your order, and click Request Return within the eligible return window.",
    },
  ];
  return (
    <StoreShell>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="font-serif text-4xl font-semibold">Frequently Asked Questions</h1>
        <div className="space-y-4">
          {faqs.map((f) => (
            <div
              key={f.q}
              className="p-6 rounded-2xl bg-[var(--ll-ivory)] border border-[var(--ll-beige)] space-y-2"
            >
              <h2 className="font-semibold text-base">{f.q}</h2>
              <p className="text-sm text-[#5E5750]">{f.a}</p>
            </div>
          ))}
        </div>
      </div>
    </StoreShell>
  );
}
