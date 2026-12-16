import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";
import { getLowStockAlerts } from "@/lib/services/inventory";

export async function GET() {
  try {
    await requireAdmin();

    const [
      totalOrders,
      pendingOrders,
      deliveredOrders,
      totalCustomers,
      totalProducts,
      revenueAgg,
      recentOrders,
      lowStockItems,
      allInventory,
      ordersForChart,
      orderItemsSold,
      expenses,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({
        where: {
          status: {
            in: ["PENDING", "PAYMENT_PENDING", "CONFIRMED", "PROCESSING", "PACKED"],
          },
        },
      }),
      prisma.order.count({ where: { status: "DELIVERED" } }),
      prisma.user.count({ where: { userType: "CUSTOMER" } }),
      prisma.product.count(),
      prisma.order.aggregate({
        where: { status: { notIn: ["CANCELLED", "REFUNDED"] } },
        _sum: { totalAmount: true },
      }),
      prisma.order.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        include: { items: true },
      }),
      getLowStockAlerts(),
      prisma.inventory.findMany({
        include: {
          variant: {
            include: {
              product: { select: { purchasePrice: true, regularPrice: true } },
            },
          },
        },
      }),
      prisma.order.findMany({
        where: {
          createdAt: { gte: new Date(Date.now() - 180 * 86400_000) },
          status: { notIn: ["CANCELLED", "REFUNDED"] },
        },
        select: { createdAt: true, totalAmount: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.orderItem.findMany({
        where: { order: { status: { notIn: ["CANCELLED", "REFUNDED"] } } },
        select: {
          productId: true,
          productName: true,
          productSlug: true,
          quantity: true,
          totalPrice: true,
          costPrice: true,
        },
      }),
      prisma.expense.findMany({
        orderBy: { incurredAt: "desc" },
      }),
    ]);

    const totalRevenue = revenueAgg._sum.totalAmount || 0;
    const totalCogs = orderItemsSold.reduce(
      (sum, item) => sum + item.costPrice * item.quantity,
      0
    );
    const operatingExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalExpenses = totalCogs + operatingExpenses;
    const netProfit = totalRevenue - totalExpenses;

    // Stock Overview
    let totalUnitsInStock = 0;
    let outOfStockCount = 0;
    let stockValueCost = 0;
    let stockValueRetail = 0;
    for (const inv of allInventory) {
      const avail = Math.max(0, inv.stockQty - inv.reservedQty);
      totalUnitsInStock += avail;
      if (avail === 0) outOfStockCount += 1;
      stockValueCost += avail * (inv.variant.product.purchasePrice || 0);
      stockValueRetail += avail * (inv.variant.product.regularPrice || 0);
    }

    // Monthly & Daily Sales Analytics
    const monthlyMap = new Map<
      string,
      { label: string; revenue: number; orders: number }
    >();
    const dailyMap = new Map<
      string,
      { label: string; revenue: number; orders: number }
    >();
    const fourteenDaysAgo = Date.now() - 14 * 86400_000;

    for (const o of ordersForChart) {
      const month = o.createdAt.toLocaleDateString("en-IN", {
        month: "short",
        year: "2-digit",
      });
      const mPrev = monthlyMap.get(month) || { label: month, revenue: 0, orders: 0 };
      mPrev.revenue += o.totalAmount;
      mPrev.orders += 1;
      monthlyMap.set(month, mPrev);

      if (o.createdAt.getTime() >= fourteenDaysAgo) {
        const day = o.createdAt.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
        });
        const dPrev = dailyMap.get(day) || { label: day, revenue: 0, orders: 0 };
        dPrev.revenue += o.totalAmount;
        dPrev.orders += 1;
        dailyMap.set(day, dPrev);
      }
    }

    // Best-Selling Products
    const bestSellerMap = new Map<
      string,
      { productId: string; name: string; slug: string; units: number; revenue: number }
    >();
    for (const item of orderItemsSold) {
      const prev = bestSellerMap.get(item.productId) || {
        productId: item.productId,
        name: item.productName,
        slug: item.productSlug,
        units: 0,
        revenue: 0,
      };
      prev.units += item.quantity;
      prev.revenue += item.totalPrice;
      bestSellerMap.set(item.productId, prev);
    }

    const bestSellingProducts = Array.from(bestSellerMap.values())
      .sort((a, b) => b.units - a.units)
      .slice(0, 5);

    return NextResponse.json({
      kpis: {
        totalRevenue,
        totalOrders,
        pendingOrders,
        deliveredOrders,
        totalCustomers,
        totalProducts,
        lowStockCount: lowStockItems.length,
        outOfStockCount,
        totalUnitsInStock,
        stockValueCost,
        stockValueRetail,
        totalCogs,
        operatingExpenses,
        totalExpenses,
        netProfit,
      },
      recentOrders,
      lowStockItems: lowStockItems.slice(0, 10),
      monthlyPerformance: Array.from(monthlyMap.values()),
      dailyPerformance: Array.from(dailyMap.values()),
      bestSellingProducts,
      recentExpenses: expenses.slice(0, 5),
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to load dashboard" },
      { status: 500 }
    );
  }
}
