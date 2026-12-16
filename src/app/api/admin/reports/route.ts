import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    await requireAdmin("reports.read");
    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") || "monthly"; // daily | weekly | monthly | annual
    const exportType = searchParams.get("export") || "";

    const daysMap: Record<string, number> = {
      daily: 1,
      weekly: 7,
      monthly: 30,
      annual: 365,
    };
    const days = daysMap[period] ?? 30;
    const since = new Date(Date.now() - days * 86400_000);

    const [orders, orderItems, customers, inventory] = await Promise.all([
      prisma.order.findMany({
        where: { createdAt: { gte: since } },
        include: { items: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.orderItem.findMany({
        where: { order: { createdAt: { gte: since }, status: { notIn: ["CANCELLED", "REFUNDED"] } } },
        include: { product: { include: { category: true } } },
      }),
      prisma.user.findMany({
        where: { userType: "CUSTOMER" },
        include: {
          orders: { select: { totalAmount: true, status: true } },
        },
      }),
      prisma.inventory.findMany({
        include: {
          variant: {
            include: {
              product: { select: { name: true, sku: true } },
              size: { select: { name: true } },
              colour: { select: { name: true } },
            },
          },
        },
      }),
    ]);

    const productSalesMap = new Map<
      string,
      { productName: string; sku: string; units: number; revenue: number }
    >();
    const categorySalesMap = new Map<
      string,
      { categoryName: string; units: number; revenue: number }
    >();

    for (const item of orderItems) {
      const pPrev = productSalesMap.get(item.productId) || {
        productName: item.productName,
        sku: item.sku,
        units: 0,
        revenue: 0,
      };
      pPrev.units += item.quantity;
      pPrev.revenue += item.totalPrice;
      productSalesMap.set(item.productId, pPrev);

      const catName = item.product.category?.name || "Uncategorized";
      const cPrev = categorySalesMap.get(catName) || {
        categoryName: catName,
        units: 0,
        revenue: 0,
      };
      cPrev.units += item.quantity;
      cPrev.revenue += item.totalPrice;
      categorySalesMap.set(catName, cPrev);
    }

    if (exportType === "orders") {
      const header = "Order Number,Customer,Date,Status,Payment Method,Payment Status,Total INR\n";
      const rows = orders
        .map(
          (o) =>
            `"${o.orderNumber}","${o.customerName.replace(/"/g, '""')}","${o.createdAt.toISOString()}","${o.status}","${o.paymentMethod}","${o.paymentStatus}",${o.totalAmount}`
        )
        .join("\n");
      return new NextResponse(header + rows, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename=orders-report-${period}.csv`,
        },
      });
    }

    if (exportType === "products") {
      const header = "Product,SKU,Units Sold,Revenue INR\n";
      const rows = Array.from(productSalesMap.values())
        .map(
          (p) =>
            `"${p.productName.replace(/"/g, '""')}","${p.sku}",${p.units},${p.revenue}`
        )
        .join("\n");
      return new NextResponse(header + rows, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename=product-sales-${period}.csv`,
        },
      });
    }

    if (exportType === "customers") {
      const header = "Customer Name,Email,Phone,Orders,Total Spent INR\n";
      const rows = customers
        .map((c) => {
          const validOrders = c.orders.filter(
            (o) => !["CANCELLED", "REFUNDED"].includes(o.status)
          );
          const spent = validOrders.reduce((s, o) => s + o.totalAmount, 0);
          return `"${c.name.replace(/"/g, '""')}","${c.email}","${c.phone || ""}",${validOrders.length},${spent}`;
        })
        .join("\n");
      return new NextResponse(header + rows, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": "attachment; filename=customers-report.csv",
        },
      });
    }

    const validOrders = orders.filter(
      (o) => !["CANCELLED", "REFUNDED"].includes(o.status)
    );
    const totalRevenue = validOrders.reduce((sum, o) => sum + o.totalAmount, 0);

    return NextResponse.json({
      period,
      summary: {
        totalRevenue,
        orderCount: orders.length,
        validOrderCount: validOrders.length,
        averageOrderValue:
          validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0,
      },
      productSales: Array.from(productSalesMap.values()).sort(
        (a, b) => b.revenue - a.revenue
      ),
      categorySales: Array.from(categorySalesMap.values()).sort(
        (a, b) => b.revenue - a.revenue
      ),
      inventorySummary: {
        totalVariants: inventory.length,
        totalUnitsInStock: inventory.reduce((s, i) => s + i.stockQty, 0),
        lowStockCount: inventory.filter(
          (i) => i.stockQty - i.reservedQty <= i.lowStockThreshold
        ).length,
      },
      customerSummary: {
        totalCustomers: customers.length,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to generate report" }, { status: 500 });
  }
}
