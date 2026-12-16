import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { StoreShell } from "@/components/layout/StoreShell";
import { CatalogExplorer } from "@/components/product/CatalogExplorer";

export const dynamic = "force-dynamic";

export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const activeCollection = sp.collection || "";
  const collections = await prisma.category.findMany({
    where: { isCollection: true, isActive: true },
    orderBy: { displayOrder: "asc" },
  });

  return (
    <StoreShell>
      <div className="bg-[var(--ll-ivory)] border-b border-[var(--ll-beige)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex gap-2 overflow-x-auto no-scrollbar">
          <Link
            href="/collections"
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-medium border ${
              !activeCollection
                ? "bg-[var(--ll-charcoal)] text-white border-[var(--ll-charcoal)]"
                : "bg-white border-[var(--ll-beige)]"
            }`}
          >
            All Collections
          </Link>
          {collections.map((c) => (
            <Link
              key={c.id}
              href={`/collections?collection=${c.slug}`}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-medium border ${
                activeCollection === c.slug
                  ? "bg-[var(--ll-charcoal)] text-white border-[var(--ll-charcoal)]"
                  : "bg-white border-[var(--ll-beige)]"
              }`}
            >
              {c.name}
            </Link>
          ))}
        </div>
      </div>

      <CatalogExplorer
        title={
          collections.find((c) => c.slug === activeCollection)?.name ||
          "Seasonal Collections"
        }
        subtitle="Explore curated edits across casual, festive, party, winter, and summer wardrobes."
        initialCollection={activeCollection}
      />
    </StoreShell>
  );
}
