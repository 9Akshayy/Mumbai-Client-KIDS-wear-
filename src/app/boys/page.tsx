import React from "react";
import { StoreShell } from "@/components/layout/StoreShell";
import { CatalogExplorer } from "@/components/product/CatalogExplorer";

export const dynamic = "force-dynamic";

export default function BoysPage() {
  return (
    <StoreShell>
      <CatalogExplorer
        title="Boys Collection"
        subtitle="Combed cotton tees, European linen shirts, tailored shorts, and festive kurtas for ages 2–16."
        initialGender="BOYS"
      />
    </StoreShell>
  );
}
