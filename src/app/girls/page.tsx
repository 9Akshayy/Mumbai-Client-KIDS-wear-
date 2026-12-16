import React from "react";
import { StoreShell } from "@/components/layout/StoreShell";
import { CatalogExplorer } from "@/components/product/CatalogExplorer";

export const dynamic = "force-dynamic";

export default function GirlsPage() {
  return (
    <StoreShell>
      <CatalogExplorer
        title="Girls Collection"
        subtitle="Tiered organic muslin dresses, broderie anglaise tops, co-ords, and heirloom party wear."
        initialGender="GIRLS"
      />
    </StoreShell>
  );
}
