import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderNumber = (searchParams.get("orderNumber") || "").trim().toUpperCase();
  const contact = (searchParams.get("contact") || "").trim().toLowerCase();

  if (!orderNumber || !contact) {
    return NextResponse.json(
      { error: "Order number and email or mobile number are required." },
      { status: 400 }
    );
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      user: { select: { email: true, phone: true } },
      items: true,
      shipments: true,
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const emailMatches =
    order.guestEmail?.toLowerCase() === contact ||
    order.user?.email?.toLowerCase() === contact;
  const phoneMatches =
    order.guestPhone?.replace(/\D/g, "").slice(-10) === contact.replace(/\D/g, "").slice(-10) ||
    order.user?.phone?.replace(/\D/g, "").slice(-10) === contact.replace(/\D/g, "").slice(-10);

  if (!emailMatches && !phoneMatches) {
    return NextResponse.json(
      { error: "Order details do not match our records." },
      { status: 403 }
    );
  }

  return NextResponse.json({
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      totalAmount: order.totalAmount,
      estimatedDelivery: order.estimatedDelivery,
      createdAt: order.createdAt,
      items: order.items,
      shipments: order.shipments,
    },
  });
}
