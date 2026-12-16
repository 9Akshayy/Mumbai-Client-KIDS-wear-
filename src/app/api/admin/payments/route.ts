import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin("payments.read");
    const payments = await prisma.payment.findMany({
      include: {
        order: { select: { orderNumber: true, customerName: true, status: true } },
        transactions: true,
        refunds: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ payments });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load payments" }, { status: 500 });
  }
}
