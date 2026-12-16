import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyRazorpayPaymentSignature } from "@/lib/services/payment";
import { commitReservedStockTx } from "@/lib/services/inventory";
import { sendNotification } from "@/lib/services/notifications";
import { getCurrentUser, getGuestSessionId } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const orderId = String(body.orderId || "");
    const razorpayOrderId = String(body.razorpay_order_id || "");
    const razorpayPaymentId = String(body.razorpay_payment_id || "");
    const razorpaySignature = String(body.razorpay_signature || "");

    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json(
        { error: "Missing Razorpay verification parameters." },
        { status: 400 }
      );
    }

    const isValid = verifyRazorpayPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!isValid) {
      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, payments: true },
    });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Idempotent check: if already captured, return success without double-deducting
    if (order.paymentStatus === "CAPTURED") {
      return NextResponse.json({
        verified: true,
        orderId: order.id,
        orderNumber: order.orderNumber,
      });
    }

    await prisma.$transaction(async (tx) => {
      if (order.stockPolicyApplied === "RESERVED") {
        await commitReservedStockTx(
          tx,
          order.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          order.orderNumber,
          order.userId
        );
      }

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "CONFIRMED",
          paymentStatus: "CAPTURED",
          stockPolicyApplied: "DEDUCTED",
        },
      });

      const payment = order.payments.find(
        (p) => p.razorpayOrderId === razorpayOrderId
      );
      if (payment) {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: "CAPTURED",
            razorpayPaymentId,
            razorpaySignature,
          },
        });
        await tx.paymentTransaction.create({
          data: {
            paymentId: payment.id,
            eventType: "PAYMENT_VERIFIED",
            externalEventId: `verify:${razorpayPaymentId}`,
            amount: order.totalAmount,
            status: "CAPTURED",
            rawPayload: { razorpayOrderId, razorpayPaymentId },
          },
        });
      }

      const existingShipment = await tx.shipment.findFirst({
        where: { orderId: order.id },
      });
      if (!existingShipment) {
        await tx.shipment.create({
          data: {
            orderId: order.id,
            provider: "MANUAL",
            status: "CONFIRMED_PENDING_DISPATCH",
            events: [
              {
                status: "CONFIRMED",
                note: "Online payment verified; ready for dispatch",
                timestamp: new Date().toISOString(),
              },
            ],
          },
        });
      }
    });

    // Clear user/guest cart after verified payment
    const user = await getCurrentUser();
    const guestSessionId = user ? null : await getGuestSessionId();
    if (user) {
      await prisma.cart.deleteMany({ where: { userId: user.id } });
    } else if (guestSessionId) {
      await prisma.cart.deleteMany({ where: { guestSessionId } });
    }

    const recipientEmail =
      order.guestEmail ||
      (order.userId
        ? (await prisma.user.findUnique({ where: { id: order.userId } }))?.email
        : null);

    if (recipientEmail) {
      await sendNotification({
        event: "PAYMENT_CONFIRMATION",
        recipient: recipientEmail,
        subject: `Payment Received — Order ${order.orderNumber}`,
        bodyHtml: `<p>Dear ${order.customerName},</p><p>Your payment of ₹${order.totalAmount.toLocaleString("en-IN")} (Ref: ${razorpayPaymentId}) for order <strong>${order.orderNumber}</strong> is confirmed.</p>`,
        templateKey: "payment_confirmation",
        variables: {
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          totalAmount: order.totalAmount,
          paymentRef: razorpayPaymentId,
        },
      });
    }

    return NextResponse.json({
      verified: true,
      orderId: order.id,
      orderNumber: order.orderNumber,
    });
  } catch (err) {
    console.error("POST /api/payments/verify error:", err);
    return NextResponse.json(
      { error: "Payment verification encountered an error." },
      { status: 500 }
    );
  }
}
