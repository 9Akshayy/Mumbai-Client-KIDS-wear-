import React from "react";
import { prisma } from "@/lib/prisma";
import { StoreShell } from "@/components/layout/StoreShell";
import { CatalogExplorer } from "@/components/product/CatalogExplorer";

export const dynamic = "force-dynamic";

export default async function GirlsPage() {
  const cat = await prisma.category
    .findFirst({
      where: { isActive: true, parentId: null, isCollection: false, genderTarget: "GIRLS" },
      orderBy: { displayOrder: "asc" },
    })
    .catch(() => null);

  return (
    <StoreShell>
      <CatalogExplorer
        title={cat?.name || "Girls Collection"}
        subtitle={
          cat?.description ||
          "Tiered organic muslin dresses, broderie anglaise tops, co-ords, and heirloom party wear."
        }
        initialGender="GIRLS"
      />
    </StoreShell>
  );
}
