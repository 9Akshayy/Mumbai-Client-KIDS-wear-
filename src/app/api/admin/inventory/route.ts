import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";
import { adjustInventoryAdmin, getLowStockAlerts } from "@/lib/services/inventory";

export async function GET(request: Request) {
  try {
    await requireAdmin("products.read");
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format");

    const [inventory, transactions, lowStock, alerts] = await Promise.all([
      prisma.inventory.findMany({
        include: {
          variant: {
            include: {
              product: { select: { id: true, name: true, sku: true, slug: true } },
              size: true,
              colour: true,
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.inventoryTransaction.findMany({
        take: 40,
        orderBy: { createdAt: "desc" },
        include: {
          variant: {
            include: {
              product: { select: { name: true } },
              size: { select: { name: true } },
              colour: { select: { name: true } },
            },
          },
          actor: { select: { name: true, email: true } },
        },
      }),
      getLowStockAlerts(),
      prisma.notification.findMany({
        where: { event: { in: ["OUT_OF_STOCK_ALERT", "LOW_STOCK_ALERT"] } },
        take: 20,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const enriched = inventory.map((i) => ({
      ...i,
      availableQty: Math.max(0, i.stockQty - i.reservedQty),
    }));

    if (format === "csv") {
      const header = "Product,Variant SKU,Size,Colour,Stock Qty,Reserved Qty,Available Qty,Low Stock Threshold\n";
      const rows = enriched
        .map(
          (i) =>
            `"${i.variant.product.name.replace(/"/g, '""')}","${i.variant.sku}","${i.variant.size.name}","${i.variant.colour.name}",${i.stockQty},${i.reservedQty},${i.availableQty},${i.lowStockThreshold}`
        )
        .join("\n");
      return new NextResponse(header + rows, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": "attachment; filename=inventory-report.csv",
        },
      });
    }

    return NextResponse.json({
      inventory: enriched,
      transactions,
      lowStock,
      outOfStock: enriched.filter((i) => i.availableQty === 0),
      alerts,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load inventory" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin("inventory.write");
    const body = await request.json();
    const variantId = String(body.variantId || "");
    const deltaQty = Number(body.deltaQty);
    const note = String(body.note || "Manual admin stock adjustment");

    if (!variantId || !Number.isInteger(deltaQty) || deltaQty === 0) {
      return NextResponse.json(
        { error: "Valid variantId and non-zero integer deltaQty required" },
        { status: 400 }
      );
    }

    const updated = await adjustInventoryAdmin({
      variantId,
      deltaQty,
      note,
      actorId: admin.id,
    });
    return NextResponse.json({ inventory: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : "Failed to adjust inventory";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
