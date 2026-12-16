import { NextResponse } from "next/server";
import { getCurrentUser, getGuestSessionId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateOrderPricing } from "@/lib/services/pricing";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const code = String(body.code || "").trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: "Coupon code is required" }, { status: 400 });
  }

  const user = await getCurrentUser();
  const guestSessionId = user ? null : await getGuestSessionId();

  const cart = user
    ? await prisma.cart.findFirst({ where: { userId: user.id }, include: { items: true } })
    : guestSessionId
    ? await prisma.cart.findUnique({ where: { guestSessionId }, include: { items: true } })
    : null;

  if (!cart || cart.items.length === 0) {
    return NextResponse.json(
      { error: "Add items to your shopping bag before applying a coupon" },
      { status: 400 }
    );
  }

  const pricing = await calculateOrderPricing({
    rawItems: cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
    couponCode: code,
    userId: user?.id,
    email: user?.email,
  });

  if (pricing.couponError) {
    return NextResponse.json({ error: pricing.couponError }, { status: 400 });
  }

  return NextResponse.json({
    valid: true,
    code: pricing.couponCode,
    discount: pricing.couponDiscount,
    pricing,
  });
}
