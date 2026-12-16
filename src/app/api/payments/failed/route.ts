import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { releaseReservedStockTx } from "@/lib/services/inventory";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const orderId = String(body.orderId || "");
    const reason = String(body.reason || "Payment cancelled or failed by customer");

    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, payments: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.paymentStatus === "CAPTURED") {
      return NextResponse.json(
        { error: "Cannot mark an already captured order as failed" },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      if (order.stockPolicyApplied === "RESERVED") {
        await releaseReservedStockTx(
          tx,
          order.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          order.orderNumber,
          order.userId
        );
      }

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "CANCELLED",
          paymentStatus: "FAILED",
          stockPolicyApplied: "RELEASED",
          notes: reason,
        },
      });

      for (const p of order.payments) {
        await tx.payment.update({
          where: { id: p.id },
          data: { status: "FAILED", failureReason: reason },
        });
      }
    });

    return NextResponse.json({ ok: true, status: "FAILED" });
  } catch (err) {
    console.error("POST /api/payments/failed error:", err);
    return NextResponse.json({ error: "Failed to record payment failure" }, { status: 500 });
  }
}
