import { NextResponse } from "next/server";
import { OrderStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";
import {
  releaseReservedStockTx,
  restoreStockTx,
} from "@/lib/services/inventory";
import {
  cancelShiprocketShipment,
  createShiprocketShipment,
  generateShiprocketAwbAndLabel,
} from "@/lib/services/shipping";
import { sendNotification } from "@/lib/services/notifications";
import { recordAuditLog } from "@/lib/services/audit";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("orders.read");
    const { id } = await context.params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        items: true,
        payments: { include: { transactions: true } },
        shipments: true,
        returnRequests: true,
        refunds: true,
      },
    });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    return NextResponse.json({ order });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load order" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin("orders.write");
    const { id } = await context.params;
    const body = await request.json();

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: true,
        items: true,
        payments: true,
        shipments: true,
      },
    });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const recipient = order.user?.email || order.guestEmail;

    // Action: Verify or manually update payment status
    if (body.action === "VERIFY_PAYMENT" || body.action === "UPDATE_PAYMENT_STATUS") {
      const nextPayStatus: PaymentStatus = body.paymentStatus
        ? (String(body.paymentStatus) as PaymentStatus)
        : order.paymentMethod === "COD"
        ? "COD_COLLECTED"
        : "CAPTURED";
      await prisma.$transaction([
        prisma.order.update({
          where: { id },
          data: { paymentStatus: nextPayStatus },
        }),
        prisma.payment.updateMany({
          where: { orderId: id },
          data: { status: nextPayStatus },
        }),
      ]);
      await recordAuditLog({
        actorId: admin.id,
        actorEmail: admin.email,
        action: "ORDER_PAYMENT_STATUS_UPDATED",
        entityType: "Order",
        entityId: id,
        newValues: { paymentStatus: nextPayStatus },
      });
      return NextResponse.json({ ok: true, paymentStatus: nextPayStatus });
    }

    // Action: Generate Shiprocket AWB & Label for an existing shipment
    if (body.action === "GENERATE_SHIPROCKET_LABEL") {
      const shipment = order.shipments.find((s) => s.shiprocketShipmentId);
      if (!shipment?.shiprocketShipmentId) {
        return NextResponse.json(
          { error: "Push order to Shiprocket first before generating AWB/label." },
          { status: 400 }
        );
      }
      const res = await generateShiprocketAwbAndLabel(shipment.shiprocketShipmentId);
      const updated = await prisma.shipment.update({
        where: { id: shipment.id },
        data: {
          ...(res.awbCode
            ? { awbCode: res.awbCode, trackingNumber: res.awbCode }
            : {}),
          ...(res.courierName ? { courierName: res.courierName } : {}),
          ...(res.labelUrl ? { labelUrl: res.labelUrl } : {}),
        },
      });
      return NextResponse.json({ shipment: updated });
    }

    // Action: Create shipment via Shiprocket or Manual tracking
    if (body.action === "CREATE_SHIPMENT") {
      const addr = order.shippingAddress as {
        houseNumber: string;
        street: string;
        city: string;
        state: string;
        pincode: string;
      };

      const sr =
        body.provider === "SHIPROCKET"
          ? await createShiprocketShipment({
              orderNumber: order.orderNumber,
              orderDate: order.createdAt,
              customerName: order.customerName,
              email: recipient || "care@avixo.in",
              phone: order.user?.phone || order.guestPhone || "9999999999",
              address: addr,
              items: order.items.map((i) => ({
                name: i.productName,
                sku: i.sku,
                units: i.quantity,
                sellingPrice: i.unitPrice,
              })),
              paymentMethod: order.paymentMethod === "COD" ? "COD" : "PREPAID",
              subTotal: order.totalAmount,
            })
          : {
              provider: "MANUAL" as const,
              courierName: String(body.courierName || "Manual Courier"),
              awbCode: String(body.trackingNumber || ""),
              trackingUrl: body.trackingUrl ? String(body.trackingUrl) : undefined,
              status: "DISPATCHED",
            };

      const shipment = await prisma.shipment.create({
        data: {
          orderId: id,
          provider: sr.provider,
          shiprocketOrderId: sr.shiprocketOrderId || null,
          shiprocketShipmentId: sr.shiprocketShipmentId || null,
          courierName: sr.courierName || body.courierName || null,
          awbCode: sr.awbCode || body.trackingNumber || null,
          trackingNumber: sr.awbCode || body.trackingNumber || null,
          trackingUrl: sr.trackingUrl || body.trackingUrl || null,
          status: sr.status,
          shippedAt: new Date(),
        },
      });

      await prisma.order.update({
        where: { id },
        data: { status: "SHIPPED" },
      });

      if (recipient) {
        await sendNotification({
          event: "SHIPPING_UPDATE",
          recipient,
          subject: `Order ${order.orderNumber} Has Shipped!`,
          bodyHtml: `<p>Your order ${order.orderNumber} has shipped via ${shipment.courierName || "our courier partner"}. Tracking: ${shipment.trackingNumber || "N/A"}</p>`,
          templateKey: "shipping_update",
          variables: {
            orderNumber: order.orderNumber,
            customerName: order.customerName,
            courierName: shipment.courierName || "Courier Partner",
            trackingNumber: shipment.trackingNumber || "Pending",
          },
        });
      }

      return NextResponse.json({ shipment });
    }

    // Action: Update Order Status
    if (body.status) {
      const nextStatus = String(body.status) as OrderStatus;

      await prisma.$transaction(async (tx) => {
        if (nextStatus === "CANCELLED" && order.status !== "CANCELLED") {
          if (order.stockPolicyApplied === "RESERVED") {
            await releaseReservedStockTx(
              tx,
              order.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
              order.orderNumber,
              admin.id
            );
          } else if (order.stockPolicyApplied === "DEDUCTED") {
            await restoreStockTx(
              tx,
              order.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
              order.orderNumber,
              "ADJUST",
              admin.id
            );
          }
          for (const s of order.shipments) {
            if (s.shiprocketOrderId) {
              await cancelShiprocketShipment(s.shiprocketOrderId).catch(() => {});
            }
          }
        }

        await tx.order.update({
          where: { id },
          data: {
            status: nextStatus,
            ...(nextStatus === "CANCELLED" ? { stockPolicyApplied: "RELEASED" } : {}),
          },
        });
      });

      if (recipient && ["DELIVERED", "CANCELLED", "SHIPPED"].includes(nextStatus)) {
        const keyMap: Record<string, string> = {
          DELIVERED: "delivery_notification",
          CANCELLED: "order_cancelled",
          SHIPPED: "shipping_update",
        };
        await sendNotification({
          event: `ORDER_${nextStatus}`,
          recipient,
          subject: `Order ${order.orderNumber} — ${nextStatus}`,
          bodyHtml: `<p>Your order ${order.orderNumber} status is now ${nextStatus}.</p>`,
          templateKey: keyMap[nextStatus],
          variables: {
            brandName: "AVIXO",
            orderNumber: order.orderNumber,
            customerName: order.customerName,
            courierName: order.shipments[0]?.courierName || "Courier",
            trackingNumber: order.shipments[0]?.trackingNumber || "N/A",
          },
        });
      }

      await recordAuditLog({
        actorId: admin.id,
        actorEmail: admin.email,
        action: "ORDER_STATUS_UPDATE",
        entityType: "Order",
        entityId: id,
        oldValues: { status: order.status },
        newValues: { status: nextStatus },
      });

      return NextResponse.json({ ok: true, status: nextStatus });
    }

    return NextResponse.json({ error: "No valid action provided" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const msg = err instanceof Error ? err.message : "Failed to update order";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
