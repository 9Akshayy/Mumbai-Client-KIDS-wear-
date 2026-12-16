import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";
import { productInputSchema } from "@/lib/validators";
import { recordAuditLog } from "@/lib/services/audit";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("products.read");
    const { id } = await context.params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        variants: {
          include: { size: true, colour: true, inventory: true },
        },
      },
    });
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json({ product });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load product" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin("products.write");
    const { id } = await context.params;
    const body = await request.json();

    // Quick partial toggle (publish/feature/etc.)
    if (body.quickToggle) {
      const updated = await prisma.product.update({
        where: { id },
        data: {
          ...(body.status ? { status: body.status } : {}),
          ...(typeof body.isFeatured === "boolean"
            ? { isFeatured: body.isFeatured }
            : {}),
          ...(typeof body.isNewArrival === "boolean"
            ? { isNewArrival: body.isNewArrival }
            : {}),
          ...(typeof body.isBestSeller === "boolean"
            ? { isBestSeller: body.isBestSeller }
            : {}),
        },
      });
      return NextResponse.json({ product: updated });
    }

    const parsed = productInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const product = await prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id },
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
        },
      });

      await tx.productImage.deleteMany({ where: { productId: id } });
      if (d.images.length > 0) {
        await tx.productImage.createMany({
          data: d.images.map((img, i) => ({
            productId: id,
            url: img.url,
            altText: img.altText || d.name,
            isPrimary: img.isPrimary || i === 0,
            sortOrder: img.sortOrder ?? i,
          })),
        });
      }

      for (const v of d.variants) {
        if (v.id) {
          await tx.productVariant.update({
            where: { id: v.id },
            data: {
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
          await tx.inventory.upsert({
            where: { variantId: v.id },
            update: {
              stockQty: v.stockQty,
              lowStockThreshold: v.lowStockThreshold,
            },
            create: {
              variantId: v.id,
              stockQty: v.stockQty,
              reservedQty: 0,
              lowStockThreshold: v.lowStockThreshold,
            },
          });
        } else {
          const createdVar = await tx.productVariant.create({
            data: {
              productId: id,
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
              variantId: createdVar.id,
              stockQty: v.stockQty,
              reservedQty: 0,
              lowStockThreshold: v.lowStockThreshold,
            },
          });
        }
      }

      return updated;
    });

    await recordAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: "PRODUCT_UPDATE",
      entityType: "Product",
      entityId: product.id,
      newValues: { name: product.name, status: product.status },
    });

    return NextResponse.json({ product });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update product" }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin("products.write");
    const { id } = await context.params;
    await prisma.product.delete({ where: { id } });
    await recordAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: "PRODUCT_DELETE",
      entityType: "Product",
      entityId: id,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Cannot delete product linked to existing orders; archive it instead." },
      { status: 400 }
    );
  }
}
