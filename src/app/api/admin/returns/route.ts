import { NextResponse } from "next/server";
import { ReturnStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";
import { issueRazorpayRefund } from "@/lib/services/payment";
import { restoreStockTx } from "@/lib/services/inventory";
import { sendNotification } from "@/lib/services/notifications";

export async function GET() {
  try {
    await requireAdmin("returns.write");
    const [returns, recentOrders] = await Promise.all([
      prisma.returnRequest.findMany({
        include: {
          order: { include: { payments: true, items: true } },
          orderItem: true,
          user: { select: { name: true, email: true } },
          refunds: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.findMany({
        take: 30,
        orderBy: { createdAt: "desc" },
        select: { id: true, orderNumber: true, customerName: true, totalAmount: true },
      }),
    ]);
    return NextResponse.json({ returns, recentOrders });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to load return & RTO records" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin("returns.write");
    const body = await request.json();
    const orderNumber = String(body.orderNumber || "").trim().toUpperCase();
    const type = body.type === "RTO" ? "RTO" : "RETURN";
    const reason = String(body.reason || "Undelivered / Customer Unavailable");
    const rtoTrackingNumber = body.rtoTrackingNumber
      ? String(body.rtoTrackingNumber).trim()
      : null;

    const order = await prisma.order.findUnique({
      where: { orderNumber },
    });
    if (!order) {
      return NextResponse.json(
        { error: `Order ${orderNumber} not found` },
        { status: 404 }
      );
    }

    const rr = await prisma.$transaction(async (tx) => {
      const created = await tx.returnRequest.create({
        data: {
          orderId: order.id,
          userId: order.userId,
          type,
          reason,
          details: body.details ? String(body.details) : null,
          status: "APPROVED",
          refundAmount: order.paymentMethod === "COD" ? 0 : order.totalAmount,
          rtoTrackingNumber,
          rtoStatus: type === "RTO" ? "INITIATED" : null,
        },
      });
      await tx.order.update({
        where: { id: order.id },
        data: { status: "RETURNED" },
      });
      return created;
    });

    return NextResponse.json({ returnRequest: rr }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to log Return / RTO" },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin("returns.write");
    const body = await request.json();
    const id = String(body.id || "");
    const status = body.status ? (String(body.status) as ReturnStatus) : undefined;
    const rtoStatus = body.rtoStatus ? String(body.rtoStatus) : undefined;
    const rtoTrackingNumber = body.rtoTrackingNumber
      ? String(body.rtoTrackingNumber)
      : undefined;
    const restockNow = Boolean(body.restockNow);
    const adminNote = body.adminNote ? String(body.adminNote) : undefined;

    const rr = await prisma.returnRequest.findUnique({
      where: { id },
      include: {
        order: { include: { items: true, payments: true, user: true } },
        orderItem: true,
      },
    });

    if (!rr) {
      return NextResponse.json(
        { error: "Return/RTO request not found" },
        { status: 404 }
      );
    }

    await prisma.$transaction(async (tx) => {
      const shouldRestore =
        !rr.stockRestored &&
        (restockNow ||
          status === "RECEIVED" ||
          status === "REFUNDED" ||
          rtoStatus === "RESTOCKED");

      if (shouldRestore) {
        const itemsToRestore = rr.orderItem
          ? [{ variantId: rr.orderItem.variantId, quantity: rr.orderItem.quantity }]
          : rr.order.items.map((i) => ({
              variantId: i.variantId,
              quantity: i.quantity,
            }));

        await restoreStockTx(
          tx,
          itemsToRestore,
          rr.order.orderNumber,
          "RETURN",
          admin.id
        );
      }

      await tx.returnRequest.update({
        where: { id },
        data: {
          ...(status ? { status } : {}),
          ...(rtoStatus ? { rtoStatus } : {}),
          ...(rtoTrackingNumber ? { rtoTrackingNumber } : {}),
          ...(shouldRestore ? { stockRestored: true } : {}),
          ...(adminNote ? { adminNote } : {}),
        },
      });

      if (status === "REFUNDED") {
        const payment = rr.order.payments.find(
          (p) => p.status === "CAPTURED" || p.status === "COD_COLLECTED"
        );
        let gatewayRefundId: string | null = null;
        let refundStatus: "PROCESSED" | "PENDING" = "PROCESSED";

        if (payment?.razorpayPaymentId && rr.refundAmount > 0) {
          const res = await issueRazorpayRefund({
            razorpayPaymentId: payment.razorpayPaymentId,
            amountInRupees: rr.refundAmount,
          });
          gatewayRefundId = res.gatewayRefundId;
          refundStatus = res.processed ? "PROCESSED" : "PENDING";
        }

        await tx.refund.create({
          data: {
            orderId: rr.orderId,
            paymentId: payment?.id ?? null,
            returnRequestId: rr.id,
            amount: rr.refundAmount,
            reason: rr.reason,
            gatewayRefundId,
            status: refundStatus,
          },
        });

        await tx.order.update({
          where: { id: rr.orderId },
          data: { status: "REFUNDED", paymentStatus: "REFUNDED" },
        });
      }
    });

    const recipient = rr.order.user?.email || rr.order.guestEmail;
    if (recipient && status) {
      await sendNotification({
        event: "RETURN_UPDATE",
        recipient,
        subject: `Return Update — Order ${rr.order.orderNumber}`,
        bodyHtml: `<p>Your return request for order ${rr.order.orderNumber} is now ${status}.</p>`,
        templateKey: "return_refund_update",
        variables: {
          orderNumber: rr.order.orderNumber,
          customerName: rr.order.customerName,
          status,
        },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to process return/RTO" }, { status: 400 });
  }
}
