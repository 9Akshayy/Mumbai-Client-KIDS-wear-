import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";
import { getStoreSettings } from "@/lib/store-data";
import { generateGstInvoicePdf } from "@/lib/services/pdf";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("orders.read");
    const { id } = await context.params;
    const [order, settings] = await Promise.all([
      prisma.order.findUnique({
        where: { id },
        include: { items: true, user: true },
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

    const pdfBytes = await generateGstInvoicePdf({
      brandName: settings.brandName,
      storeAddress: settings.storeAddress,
      contactEmail: settings.contactEmail,
      orderNumber: order.orderNumber,
      createdAt: order.createdAt,
      customerName: order.customerName,
      customerEmail: order.user?.email || order.guestEmail || "",
      customerPhone: order.user?.phone || order.guestPhone || addr.phone || "",
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      shippingAddress: addr,
      items: order.items,
      subtotal: order.subtotal,
      couponCode: order.couponCode,
      couponDiscount: order.couponDiscount,
      shippingCharge: order.shippingCharge,
      codFee: order.codFee,
      taxAmount: order.taxAmount,
      totalAmount: order.totalAmount,
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=Invoice-${order.orderNumber}.pdf`,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to generate PDF invoice" },
      { status: 500 }
    );
  }
}
