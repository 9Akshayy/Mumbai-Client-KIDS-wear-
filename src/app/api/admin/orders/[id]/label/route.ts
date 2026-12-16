import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";
import { getStoreSettings } from "@/lib/store-data";
import { generateShippingLabelPdf } from "@/lib/services/pdf";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("shipments.write");
    const { id } = await context.params;
    const [order, settings] = await Promise.all([
      prisma.order.findUnique({
        where: { id },
        include: { items: true, shipments: true, user: true },
      }),
      getStoreSettings(),
    ]);

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const addr = (order.shippingAddress || {}) as {
      houseNumber?: string;
      street?: string;
      city?: string;
      state?: string;
      pincode?: string;
      phone?: string;
    };
    const shipment = order.shipments[0];

    const pdfBytes = await generateShippingLabelPdf({
      brandName: settings.brandName,
      storeAddress: settings.storeAddress,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerPhone: order.user?.phone || order.guestPhone || addr.phone || "",
      paymentMethod: order.paymentMethod,
      totalAmount: order.totalAmount,
      courierName: shipment?.courierName || "Manual Dispatch",
      awbCode: shipment?.awbCode || shipment?.trackingNumber || order.orderNumber,
      shippingAddress: addr,
      itemsCount: order.items.reduce((s, i) => s + i.quantity, 0),
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=ShippingLabel-${order.orderNumber}.pdf`,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to generate shipping label PDF" },
      { status: 500 }
    );
  }
}
