import React from "react";
import { StoreShell } from "@/components/layout/StoreShell";
import { CatalogExplorer } from "@/components/product/CatalogExplorer";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  return (
    <StoreShell>
      <CatalogExplorer
        title="Shop All Kidswear"
        subtitle="Organic cottons, double-gauze muslins, and tailored linens for newborns to 16 years."
        initialGender={sp.gender?.toUpperCase() || ""}
        initialAgeGroup={sp.ageGroup || ""}
        initialCategory={sp.category || ""}
        initialCollection={sp.collection || ""}
        initialQuery={sp.q || ""}
      />
    </StoreShell>
  );
}
