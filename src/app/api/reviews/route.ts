import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, AuthError } from "@/lib/auth";
import { reviewInputSchema } from "@/lib/validators";
import { sanitizePlainText } from "@/lib/security";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const parsed = reviewInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review" },
        { status: 400 }
      );
    }

    const verifiedOrder = await prisma.order.findFirst({
      where: {
        userId: user.id,
        status: { in: ["DELIVERED", "CONFIRMED", "SHIPPED"] },
        items: { some: { productId: parsed.data.productId } },
      },
    });

    const review = await prisma.review.create({
      data: {
        productId: parsed.data.productId,
        userId: user.id,
        orderId: verifiedOrder?.id ?? null,
        rating: parsed.data.rating,
        title: parsed.data.title ? sanitizePlainText(parsed.data.title) : null,
        comment: sanitizePlainText(parsed.data.comment),
        isVerifiedPurchase: Boolean(verifiedOrder),
        status: "PENDING",
      },
    });

    return NextResponse.json({
      review,
      message: "Thank you! Your review has been submitted for moderation.",
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
