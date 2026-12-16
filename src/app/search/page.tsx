import React from "react";
import { StoreShell } from "@/components/layout/StoreShell";
import { CatalogExplorer } from "@/components/product/CatalogExplorer";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  return (
    <StoreShell>
      <CatalogExplorer
        title={q ? `Search: “${q}”` : "Search Kidswear"}
        subtitle="Filter results by age, size, colour, fabric, or price."
        initialQuery={q}
      />
    </StoreShell>
  );
}
