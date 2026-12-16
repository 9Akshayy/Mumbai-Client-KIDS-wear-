import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";
import { productInputSchema } from "@/lib/validators";
import { recordAuditLog } from "@/lib/services/audit";

export async function GET(request: Request) {
  try {
    await requireAdmin("products.read");
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const status = searchParams.get("status") || "";

    const [products, soldAgg] = await Promise.all([
      prisma.product.findMany({
        where: {
          ...(q
            ? {
                OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { sku: { contains: q, mode: "insensitive" } },
                ],
              }
            : {}),
          ...(status ? { status: status as "DRAFT" | "PUBLISHED" | "ARCHIVED" } : {}),
        },
        include: {
          category: true,
          subcategory: true,
          images: { orderBy: { sortOrder: "asc" } },
          variants: {
            include: { size: true, colour: true, inventory: true },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.orderItem.groupBy({
        by: ["productId"],
        where: { order: { status: { notIn: ["CANCELLED", "REFUNDED"] } } },
        _sum: { quantity: true, totalPrice: true },
      }),
    ]);

    const analyticsMap = new Map(
      soldAgg.map((s) => [
        s.productId,
        {
          unitsSold: s._sum.quantity || 0,
          revenue: s._sum.totalPrice || 0,
        },
      ])
    );

    const enriched = products.map((p) => {
      const stats = analyticsMap.get(p.id) || { unitsSold: 0, revenue: 0 };
      const sellPrice = p.salePrice ?? p.regularPrice;
      const profitPerUnit = sellPrice - (p.purchasePrice || 0);
      const marginPct =
        sellPrice > 0 ? Math.round((profitPerUnit / sellPrice) * 100) : 0;
      return {
        ...p,
        analytics: {
          ...stats,
          profitPerUnit,
          marginPct,
        },
      };
    });

    return NextResponse.json({ products: enriched });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load products" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin("products.write");
    const body = await request.json();
    const parsed = productInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name: d.name,
          slug: d.slug,
          sku: d.sku,
          description: d.description,
          categoryId: d.categoryId,
          subcategoryId: d.subcategoryId || null,
          gender: d.gender,
          ageGroup: d.ageGroup,
          brand: d.brand,
          fabric: d.fabric,
          materialInfo: d.materialInfo || null,
          careInstructions: d.careInstructions || null,
          tags: d.tags,
          purchasePrice: d.purchasePrice,
          regularPrice: d.regularPrice,
          salePrice: d.salePrice || null,
          taxRate: d.taxRate,
          taxCategory: d.taxCategory,
          status: d.status,
          isFeatured: d.isFeatured,
          isNewArrival: d.isNewArrival,
          isBestSeller: d.isBestSeller,
          seoTitle: d.seoTitle || d.name,
          seoDescription: d.seoDescription || d.description.slice(0, 155),
          images: {
            create: d.images.map((img, i) => ({
              url: img.url,
              altText: img.altText || d.name,
              isPrimary: img.isPrimary || i === 0,
              sortOrder: img.sortOrder ?? i,
            })),
          },
        },
      });

      for (const v of d.variants) {
        const variant = await tx.productVariant.create({
          data: {
            productId: created.id,
            sizeId: v.sizeId,
            colourId: v.colourId,
            sku: v.sku,
            barcode: v.barcode || null,
            priceOverride: v.priceOverride || null,
            salePriceOverride: v.salePriceOverride || null,
            imageUrl: v.imageUrl || null,
            isActive: v.isActive,
          },
        });
        await tx.inventory.create({
          data: {
            variantId: variant.id,
            stockQty: v.stockQty,
            reservedQty: 0,
            lowStockThreshold: v.lowStockThreshold,
          },
        });
        await tx.inventoryTransaction.create({
          data: {
            variantId: variant.id,
            type: "RESTOCK",
            deltaQty: v.stockQty,
            balanceAfter: v.stockQty,
            note: "Initial stock on product creation",
            actorId: admin.id,
          },
        });
      }

      return created;
    });

    await recordAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: "PRODUCT_CREATE",
      entityType: "Product",
      entityId: product.id,
      newValues: { name: product.name, sku: product.sku },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : "Failed to create product";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
