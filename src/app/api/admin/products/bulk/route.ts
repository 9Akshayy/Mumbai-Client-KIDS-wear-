import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { GenderTarget, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/format";

export async function GET() {
  try {
    await requireAdmin("products.read");

    const products = await prisma.product.findMany({
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        variants: {
          include: { size: true, colour: true, inventory: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const rows: Array<Record<string, unknown>> = [];
    for (const p of products) {
      for (const v of p.variants) {
        rows.push({
          ProductName: p.name,
          Slug: p.slug,
          MasterSKU: p.sku,
          Description: p.description,
          CategorySlug: p.category.slug,
          Gender: p.gender,
          AgeGroup: p.ageGroup,
          Fabric: p.fabric,
          PurchasePrice: p.purchasePrice,
          RegularPrice: p.regularPrice,
          SalePrice: p.salePrice ?? "",
          Status: p.status,
          VariantSKU: v.sku,
          SizeCode: v.size.code,
          ColourName: v.colour.name,
          StockQty: v.inventory?.stockQty ?? 0,
          ImageURL: p.images[0]?.url || "/images/prod-boys-tee.jpg",
        });
      }
    }

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(
      rows.length > 0
        ? rows
        : [
            {
              ProductName: "Sample Organic Cotton Tee",
              Slug: "sample-organic-cotton-tee",
              MasterSKU: "LL-BLK-001",
              Description: "Soft 100% organic cotton kids tee",
              CategorySlug: "boys-collection",
              Gender: "BOYS",
              AgeGroup: "5-8 Years",
              Fabric: "100% Organic Cotton",
              PurchasePrice: 450,
              RegularPrice: 999,
              SalePrice: 849,
              Status: "PUBLISHED",
              VariantSKU: "LL-BLK-001-BLU-5Y",
              SizeCode: "5Y",
              ColourName: "Blue",
              StockQty: 15,
              ImageURL: "/images/prod-boys-tee.jpg",
            },
          ]
    );
    XLSX.utils.book_append_sheet(wb, ws, "Products");
    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": "attachment; filename=avixo-catalog.xlsx",
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to export Excel catalog" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin("products.write");
    const contentType = request.headers.get("content-type") || "";
    let rows: Array<Record<string, unknown>> = [];

    if (contentType.includes("multipart/form-data")) {
      const fd = await request.formData();
      const file = fd.get("file");
      if (!file || !(file instanceof File)) {
        return NextResponse.json(
          { error: "Excel or CSV file required" },
          { status: 400 }
        );
      }
      const buf = Buffer.from(await file.arrayBuffer());
      const wb = XLSX.read(buf, { type: "buffer" });
      const sheetName = wb.SheetNames[0];
      if (!sheetName) {
        return NextResponse.json({ error: "Empty workbook" }, { status: 400 });
      }
      rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName]);
    } else {
      const json = await request.json();
      rows = Array.isArray(json.rows) ? json.rows : [];
    }

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "No product rows found in upload" },
        { status: 400 }
      );
    }

    const [categories, sizes, colours] = await Promise.all([
      prisma.category.findMany(),
      prisma.size.findMany(),
      prisma.colour.findMany(),
    ]);
    const catBySlug = new Map(categories.map((c) => [c.slug, c.id]));
    const defaultCatId = categories[0]?.id;
    const sizeByCode = new Map(sizes.map((s) => [s.code.toUpperCase(), s.id]));
    const colourByName = new Map(
      colours.map((c) => [c.name.toLowerCase(), c.id])
    );

    let createdCount = 0;
    let updatedCount = 0;
    const errors: string[] = [];

    for (let idx = 0; idx < rows.length; idx++) {
      const r = rows[idx];
      const name = String(r.ProductName || "").trim();
      const masterSku = String(r.MasterSKU || "").trim();
      if (!name || !masterSku) {
        errors.push(`Row ${idx + 2}: ProductName and MasterSKU are required.`);
        continue;
      }

      const slug = String(r.Slug || slugify(name)).trim();
      const categoryId =
        catBySlug.get(String(r.CategorySlug || "").trim()) || defaultCatId;
      if (!categoryId) continue;

      const genderRaw = String(r.Gender || "UNISEX").toUpperCase();
      const gender: GenderTarget = ["BABY", "BOYS", "GIRLS", "UNISEX"].includes(
        genderRaw
      )
        ? (genderRaw as GenderTarget)
        : "UNISEX";

      const statusRaw = String(r.Status || "PUBLISHED").toUpperCase();
      const status: ProductStatus = ["DRAFT", "PUBLISHED", "ARCHIVED"].includes(
        statusRaw
      )
        ? (statusRaw as ProductStatus)
        : "PUBLISHED";

      const purchasePrice = Math.max(0, Number(r.PurchasePrice || 0));
      const regularPrice = Math.max(1, Number(r.RegularPrice || 999));
      const salePrice = r.SalePrice ? Number(r.SalePrice) : null;
      const imageUrl = String(r.ImageURL || "/images/prod-boys-tee.jpg").trim();

      let product = await prisma.product.findUnique({ where: { sku: masterSku } });
      if (!product) {
        product = await prisma.product.create({
          data: {
            name,
            slug,
            sku: masterSku,
            description: String(r.Description || name),
            categoryId,
            gender,
            ageGroup: String(r.AgeGroup || "5-8 Years"),
            fabric: String(r.Fabric || "100% Organic Cotton"),
            purchasePrice,
            regularPrice,
            salePrice,
            status,
            images: {
              create: { url: imageUrl, altText: name, isPrimary: true, sortOrder: 0 },
            },
          },
        });
        createdCount += 1;
      } else {
        product = await prisma.product.update({
          where: { id: product.id },
          data: {
            name,
            purchasePrice,
            regularPrice,
            salePrice,
            status,
          },
        });
        updatedCount += 1;
      }

      const sizeId =
        sizeByCode.get(String(r.SizeCode || "5Y").trim().toUpperCase()) ||
        sizes[0]?.id;
      const colourId =
        colourByName.get(String(r.ColourName || "Warm Ivory").trim().toLowerCase()) ||
        colours[0]?.id;

      if (sizeId && colourId) {
        const vSku = String(
          r.VariantSKU || `${masterSku}-${r.SizeCode || "STD"}-${idx + 1}`
        ).trim();
        const stockQty = Math.max(0, Number(r.StockQty || 10));

        const existingVar = await prisma.productVariant.findUnique({
          where: { sku: vSku },
        });

        if (!existingVar) {
          const createdVar = await prisma.productVariant.create({
            data: {
              productId: product.id,
              sizeId,
              colourId,
              sku: vSku,
              isActive: true,
            },
          });
          await prisma.inventory.create({
            data: { variantId: createdVar.id, stockQty, reservedQty: 0 },
          });
          await prisma.inventoryTransaction.create({
            data: {
              variantId: createdVar.id,
              type: "RESTOCK",
              deltaQty: stockQty,
              balanceAfter: stockQty,
              note: "Bulk import initial stock",
              actorId: admin.id,
            },
          });
        } else {
          await prisma.inventory.upsert({
            where: { variantId: existingVar.id },
            update: { stockQty },
            create: { variantId: existingVar.id, stockQty, reservedQty: 0 },
          });
        }
      }
    }

    return NextResponse.json({
      createdCount,
      updatedCount,
      errors,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Bulk product import failed" },
      { status: 400 }
    );
  }
}
