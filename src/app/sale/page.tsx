import React from "react";
import { StoreShell } from "@/components/layout/StoreShell";
import { CatalogExplorer } from "@/components/product/CatalogExplorer";

export const dynamic = "force-dynamic";

export default function SalePage() {
  return (
    <StoreShell>
      <CatalogExplorer
        title="Seasonal Sale"
        subtitle="Limited-time savings on organic essentials, dresses, and festive favourites."
        initialOnSale={true}
      />
    </StoreShell>
  );
}
