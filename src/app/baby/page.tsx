import React from "react";
import { prisma } from "@/lib/prisma";
import { StoreShell } from "@/components/layout/StoreShell";
import { CatalogExplorer } from "@/components/product/CatalogExplorer";

export const dynamic = "force-dynamic";

export default async function BabyPage() {
  const cat = await prisma.category
    .findFirst({
      where: { isActive: true, parentId: null, isCollection: false, genderTarget: "BABY" },
      orderBy: { displayOrder: "asc" },
    })
    .catch(() => null);

  return (
    <StoreShell>
      <CatalogExplorer
        title={cat?.name || "Baby Collection"}
        subtitle={
          cat?.description ||
          "Ultra-gentle organic waffle rompers, kimono bodysuits, and newborn essentials for 0–24 months."
        }
        initialGender="BABY"
      />
    </StoreShell>
  );
}
