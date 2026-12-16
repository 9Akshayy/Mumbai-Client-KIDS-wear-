import { NextResponse } from "next/server";
import { Prisma, GenderTarget } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const gender = searchParams.get("gender")?.toUpperCase() || "";
    const ageGroup = searchParams.get("ageGroup")?.trim() || "";
    const category = searchParams.get("category")?.trim() || "";
    const collection = searchParams.get("collection")?.trim() || "";
    const size = searchParams.get("size")?.trim() || "";
    const colour = searchParams.get("colour")?.trim() || "";
    const fabric = searchParams.get("fabric")?.trim() || "";
    const minPrice = Number(searchParams.get("minPrice") || 0);
    const maxPrice = Number(searchParams.get("maxPrice") || 0);
    const inStock = searchParams.get("inStock") === "true";
    const onSale = searchParams.get("onSale") === "true";
    const newArrivals = searchParams.get("newArrivals") === "true";
    const bestSellers = searchParams.get("bestSellers") === "true";
    const featured = searchParams.get("featured") === "true";
    const sort = searchParams.get("sort") || "featured";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(48, Math.max(1, Number(searchParams.get("limit") || 12)));

    const where: Prisma.ProductWhereInput = {
      status: "PUBLISHED",
    };

    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { fabric: { contains: q, mode: "insensitive" } },
        { sku: { contains: q, mode: "insensitive" } },
        { tags: { has: q.toLowerCase() } },
      ];
    }

    if (gender && ["BABY", "BOYS", "GIRLS", "UNISEX"].includes(gender)) {
      if (gender === "BOYS" || gender === "GIRLS") {
        where.gender = { in: [gender as GenderTarget, "UNISEX"] };
      } else {
        where.gender = gender as GenderTarget;
      }
    }

    if (ageGroup) {
      where.ageGroup = { equals: ageGroup, mode: "insensitive" };
    }

    if (category) {
      const catRecord = await prisma.category.findUnique({
        where: { slug: category },
        include: { children: { select: { id: true } } },
      });
      if (catRecord) {
        const ids = [catRecord.id, ...catRecord.children.map((c) => c.id)];
        where.OR = [
          ...(where.OR || []),
          { categoryId: { in: ids } },
          { subcategoryId: { in: ids } },
        ];
      }
    }

    if (collection) {
      if (collection === "new-arrivals") {
        where.isNewArrival = true;
      } else if (collection === "best-sellers") {
        where.isBestSeller = true;
      } else if (collection === "sale") {
        where.salePrice = { not: null };
      } else {
        where.tags = { has: collection.toLowerCase() };
      }
    }

    if (fabric) {
      where.fabric = { contains: fabric, mode: "insensitive" };
    }

    if (onSale) {
      where.salePrice = { not: null };
    }
    if (newArrivals) {
      where.isNewArrival = true;
    }
    if (bestSellers) {
      where.isBestSeller = true;
    }
    if (featured) {
      where.isFeatured = true;
    }

    if (minPrice > 0 || maxPrice > 0) {
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        {
          OR: [
            {
              salePrice: {
                ...(minPrice > 0 ? { gte: minPrice } : {}),
                ...(maxPrice > 0 ? { lte: maxPrice } : {}),
              },
            },
            {
              salePrice: null,
              regularPrice: {
                ...(minPrice > 0 ? { gte: minPrice } : {}),
                ...(maxPrice > 0 ? { lte: maxPrice } : {}),
              },
            },
          ],
        },
      ];
    }

    if (size || colour || inStock) {
      where.variants = {
        some: {
          isActive: true,
          ...(size ? { size: { code: size } } : {}),
          ...(colour
            ? { colour: { name: { equals: colour, mode: "insensitive" } } }
            : {}),
          ...(inStock
            ? {
                inventory: {
                  stockQty: { gt: 0 },
                },
              }
            : {}),
        },
      };
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput[] = [
      { isFeatured: "desc" },
      { createdAt: "desc" },
    ];
    if (sort === "newest") {
      orderBy = [{ createdAt: "desc" }];
    } else if (sort === "price_asc") {
      orderBy = [{ salePrice: "asc" }, { regularPrice: "asc" }];
    } else if (sort === "price_desc") {
      orderBy = [{ regularPrice: "desc" }];
    } else if (sort === "popularity") {
      orderBy = [{ popularityScore: "desc" }, { isBestSeller: "desc" }];
    } else if (sort === "rating") {
      orderBy = [{ avgRating: "desc" }, { reviewCount: "desc" }];
    }

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          subcategory: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: "asc" } },
          variants: {
            where: { isActive: true },
            include: {
              size: true,
              colour: true,
              inventory: true,
            },
            orderBy: { size: { sortOrder: "asc" } },
          },
        },
      }),
    ]);

    const enriched = products.map((p) => {
      const totalAvailable = p.variants.reduce(
        (sum, v) =>
          sum +
          (v.inventory ? Math.max(0, v.inventory.stockQty - v.inventory.reservedQty) : 0),
        0
      );
      return {
        ...p,
        totalAvailable,
        inStock: totalAvailable > 0,
      };
    });

    return NextResponse.json({
      products: enriched,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error("GET /api/products error:", err);
    return NextResponse.json(
      { error: "Failed to load products" },
      { status: 500 }
    );
  }
}
