import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { StoreShell } from "@/components/layout/StoreShell";
import { CatalogExplorer } from "@/components/product/CatalogExplorer";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = await prisma.category.findUnique({ where: { slug } });
  if (!cat) return { title: "Category" };
  return {
    title: cat.seoTitle || cat.name,
    description: cat.seoDescription || cat.description || undefined,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cat = await prisma.category.findUnique({ where: { slug } });
  if (!cat) notFound();

  return (
    <StoreShell>
      <CatalogExplorer
        title={cat.name}
        subtitle={cat.description || undefined}
        initialCategory={cat.isCollection ? "" : cat.slug}
        initialCollection={cat.isCollection ? cat.slug : ""}
      />
    </StoreShell>
  );
}
