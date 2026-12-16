import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [categories, sizes, colours] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: "asc" },
      include: {
        children: {
          where: { isActive: true },
          orderBy: { displayOrder: "asc" },
        },
      },
    }),
    prisma.size.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.colour.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  return NextResponse.json({
    categories: categories.filter((c) => !c.parentId && !c.isCollection),
    collections: categories.filter((c) => c.isCollection),
    sizes,
    colours,
  });
}
