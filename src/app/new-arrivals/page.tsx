import React from "react";
import { StoreShell } from "@/components/layout/StoreShell";
import { CatalogExplorer } from "@/components/product/CatalogExplorer";

export const dynamic = "force-dynamic";

export default function NewArrivalsPage() {
  return (
    <StoreShell>
      <CatalogExplorer
        title="New Arrivals"
        subtitle="Freshly woven seasonal silhouettes designed for delicate skin and effortless play."
        initialNewArrivals={true}
      />
    </StoreShell>
  );
}
