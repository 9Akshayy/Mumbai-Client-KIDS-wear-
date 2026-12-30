import React from "react";
import { prisma } from "@/lib/prisma";
import { StoreShell } from "@/components/layout/StoreShell";
import { CatalogExplorer } from "@/components/product/CatalogExplorer";

export const dynamic = "force-dynamic";

export default async function BoysPage() {
  const cat = await prisma.category
    .findFirst({
      where: { isActive: true, parentId: null, isCollection: false, genderTarget: "BOYS" },
      orderBy: { displayOrder: "asc" },
    })
    .catch(() => null);

  return (
    <StoreShell>
      <CatalogExplorer
        title={cat?.name || "Boys Collection"}
        subtitle={
          cat?.description ||
          "Combed cotton tees, European linen shirts, tailored shorts, and festive kurtas for ages 2–16."
        }
        initialGender="BOYS"
      />
    </StoreShell>
  );
}
