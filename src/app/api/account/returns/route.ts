import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { returnRequestSchema } from "@/lib/validators";
import { sanitizePlainText } from "@/lib/security";
import { sendNotification } from "@/lib/services/notifications";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const parsed = returnRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid return request" },
        { status: 400 }
      );
    }

    const order = await prisma.order.findFirst({
      where: { id: parsed.data.orderId, userId: user.id },
      include: { items: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (!["DELIVERED", "CONFIRMED", "SHIPPED"].includes(order.status)) {
      return NextResponse.json(
        { error: "Return requests are only eligible for delivered or active orders." },
        { status: 400 }
      );
    }

    const refundAmount = parsed.data.orderItemId
      ? order.items.find((i) => i.id === parsed.data.orderItemId)?.totalPrice ?? order.totalAmount
      : order.totalAmount;

    const rr = await prisma.$transaction(async (tx) => {
      const created = await tx.returnRequest.create({
        data: {
          orderId: order.id,
          orderItemId: parsed.data.orderItemId ?? null,
          userId: user.id,
          reason: sanitizePlainText(parsed.data.reason),
          details: parsed.data.details ? sanitizePlainText(parsed.data.details) : null,
          status: "REQUESTED",
          refundAmount,
        },
      });
      await tx.order.update({
        where: { id: order.id },
        data: { status: "RETURN_REQUESTED" },
      });
      return created;
    });

    await sendNotification({
      event: "RETURN_REQUESTED",
      recipient: user.email,
      subject: `Return Request Received for ${order.orderNumber}`,
      bodyHtml: `<p>Dear ${user.name},</p><p>We have received your return request for order <strong>${order.orderNumber}</strong>.</p>`,
      templateKey: "return_refund_update",
      variables: {
        orderNumber: order.orderNumber,
        customerName: user.name,
        status: "REQUESTED",
      },
    });

    return NextResponse.json({ returnRequest: rr }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to submit return request" }, { status: 500 });
  }
}
