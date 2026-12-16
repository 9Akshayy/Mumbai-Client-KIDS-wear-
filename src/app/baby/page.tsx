import React from "react";
import { StoreShell } from "@/components/layout/StoreShell";
import { CatalogExplorer } from "@/components/product/CatalogExplorer";

export const dynamic = "force-dynamic";

export default function BabyPage() {
  return (
    <StoreShell>
      <CatalogExplorer
        title="Baby Collection"
        subtitle="Ultra-gentle organic waffle rompers, kimono bodysuits, and newborn essentials for 0–24 months."
        initialGender="BABY"
      />
    </StoreShell>
  );
}
