import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyRazorpayWebhookSignature } from "@/lib/services/payment";
import {
  commitReservedStockTx,
  releaseReservedStockTx,
} from "@/lib/services/inventory";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  const eventId = request.headers.get("x-razorpay-event-id") || undefined;

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let payload: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          amount?: number;
          error_description?: string;
        };
      };
    };
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const eventType = payload.event || "";
  const paymentEntity = payload.payload?.payment?.entity;
  const rzpOrderId = paymentEntity?.order_id;
  const rzpPaymentId = paymentEntity?.id;

  if (!rzpOrderId) {
    return NextResponse.json({ received: true });
  }

  const dedupeKey = eventId || `${eventType}:${rzpPaymentId || rzpOrderId}`;
  const existingTxn = await prisma.paymentTransaction.findUnique({
    where: { externalEventId: dedupeKey },
  });
  if (existingTxn) {
    // Duplicate webhook event: acknowledge idempotently
    return NextResponse.json({ received: true, duplicate: true });
  }

  const payment = await prisma.payment.findUnique({
    where: { razorpayOrderId: rzpOrderId },
    include: {
      order: { include: { items: true } },
    },
  });

  if (!payment) {
    return NextResponse.json({ received: true });
  }

  if (eventType === "payment.captured" || eventType === "order.paid") {
    await prisma.$transaction(async (tx) => {
      if (payment.order.stockPolicyApplied === "RESERVED") {
        await commitReservedStockTx(
          tx,
          payment.order.items.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
          })),
          payment.order.orderNumber,
          payment.order.userId
        );
      }

      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          status:
            payment.order.status === "PAYMENT_PENDING" ||
            payment.order.status === "PENDING"
              ? "CONFIRMED"
              : payment.order.status,
          paymentStatus: "CAPTURED",
          stockPolicyApplied: "DEDUCTED",
        },
      });

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "CAPTURED",
          razorpayPaymentId: rzpPaymentId || payment.razorpayPaymentId,
        },
      });

      await tx.paymentTransaction.create({
        data: {
          paymentId: payment.id,
          eventType,
          externalEventId: dedupeKey,
          amount: Math.round((paymentEntity?.amount || payment.amount * 100) / 100),
          status: "CAPTURED",
          rawPayload: payload as object,
        },
      });
    });
  } else if (eventType === "payment.failed") {
    await prisma.$transaction(async (tx) => {
      if (payment.order.stockPolicyApplied === "RESERVED") {
        await releaseReservedStockTx(
          tx,
          payment.order.items.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
          })),
          payment.order.orderNumber,
          payment.order.userId
        );
      }

      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          status: "CANCELLED",
          paymentStatus: "FAILED",
          stockPolicyApplied: "RELEASED",
        },
      });

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "FAILED",
          failureReason: paymentEntity?.error_description || "Webhook payment.failed",
        },
      });

      await tx.paymentTransaction.create({
        data: {
          paymentId: payment.id,
          eventType,
          externalEventId: dedupeKey,
          amount: payment.amount,
          status: "FAILED",
          rawPayload: payload as object,
        },
      });
    });
  }

  return NextResponse.json({ received: true });
}
