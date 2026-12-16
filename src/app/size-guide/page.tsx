import React from "react";
import { StoreShell } from "@/components/layout/StoreShell";

export const dynamic = "force-dynamic";

export default function SizeGuidePage() {
  return (
    <StoreShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="font-serif text-4xl font-semibold">Size & Fit Guide</h1>
        <p className="text-sm text-[#5E5750]">
          Our garments are cut with gentle breathing room for active play. If your
          child is between sizes, we recommend sizing up for longevity.
        </p>
        <div className="overflow-x-auto rounded-2xl border border-[var(--ll-beige)]">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--ll-ivory)] text-xs uppercase text-[#7A6A5C]">
              <tr>
                <th className="p-4">Age / Label</th>
                <th className="p-4">Height (cm)</th>
                <th className="p-4">Chest (in)</th>
                <th className="p-4">Waist (in)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ll-beige)]">
              {[
                ["0–3 Months", "56–62 cm", "16.5 in", "16.5 in"],
                ["3–6 Months", "62–68 cm", "17.5 in", "17.0 in"],
                ["6–12 Months", "68–76 cm", "18.5 in", "18.0 in"],
                ["12–24 Months", "80–92 cm", "20.0 in", "19.0 in"],
                ["2–4 Years", "92–104 cm", "21.5 in", "20.5 in"],
                ["5–8 Years", "110–128 cm", "24–26 in", "22–23.5 in"],
                ["9–12 Years", "134–152 cm", "27.5–30 in", "24.5–26.5 in"],
                ["13–16 Years", "158–170 cm", "31.5–34.5 in", "27.5–29.5 in"],
              ].map((r) => (
                <tr key={r[0]}>
                  <td className="p-4 font-medium">{r[0]}</td>
                  <td className="p-4">{r[1]}</td>
                  <td className="p-4">{r[2]}</td>
                  <td className="p-4">{r[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </StoreShell>
  );
}
