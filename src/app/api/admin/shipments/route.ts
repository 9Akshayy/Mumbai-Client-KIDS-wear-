import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin("shipments.write");
    const shipments = await prisma.shipment.findMany({
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            customerName: true,
            status: true,
            shippingAddress: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ shipments });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load shipments" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin("shipments.write");
    const body = await request.json();
    const id = String(body.id || "");
    const status = String(body.status || "");
    const courierName = body.courierName ? String(body.courierName) : undefined;
    const trackingNumber = body.trackingNumber
      ? String(body.trackingNumber)
      : undefined;
    const trackingUrl = body.trackingUrl ? String(body.trackingUrl) : undefined;

    const existing = await prisma.shipment.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Shipment not found" }, { status: 404 });
    }

    const prevEvents = Array.isArray(existing.events) ? existing.events : [];
    const nextEvents = [
      ...prevEvents,
      {
        status: status || existing.status,
        note: body.note || `Shipment updated to ${status || existing.status}`,
        timestamp: new Date().toISOString(),
      },
    ];

    const updated = await prisma.shipment.update({
      where: { id },
      data: {
        ...(status ? { status } : {}),
        ...(courierName ? { courierName } : {}),
        ...(trackingNumber ? { trackingNumber, awbCode: trackingNumber } : {}),
        ...(trackingUrl ? { trackingUrl } : {}),
        ...(status === "DELIVERED" ? { deliveredAt: new Date() } : {}),
        events: nextEvents,
      },
    });

    if (status === "OUT_FOR_DELIVERY" || status === "DELIVERED" || status === "SHIPPED") {
      await prisma.order.update({
        where: { id: existing.orderId },
        data: { status },
      });
    }

    return NextResponse.json({ shipment: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update shipment" }, { status: 400 });
  }
}
