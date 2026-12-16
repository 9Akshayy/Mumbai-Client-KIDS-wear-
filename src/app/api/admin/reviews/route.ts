import { NextResponse } from "next/server";
import { ReviewStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin("reviews.write");
    const reviews = await prisma.review.findMany({
      include: {
        user: { select: { name: true, email: true } },
        product: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ reviews });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load reviews" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin("reviews.write");
    const body = await request.json();
    const id = String(body.id || "");
    const status = String(body.status || "") as ReviewStatus;
    if (!id || !["PENDING", "APPROVED", "REJECTED"].includes(status)) {
      return NextResponse.json({ error: "Invalid review update" }, { status: 400 });
    }

    const updated = await prisma.review.update({
      where: { id },
      data: { status },
    });

    const stats = await prisma.review.aggregate({
      where: { productId: updated.productId, status: "APPROVED" },
      _avg: { rating: true },
      _count: { id: true },
    });

    await prisma.product.update({
      where: { id: updated.productId },
      data: {
        avgRating: Number((stats._avg.rating || 0).toFixed(2)),
        reviewCount: stats._count.id,
      },
    });

    return NextResponse.json({ review: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update review" }, { status: 400 });
  }
}
