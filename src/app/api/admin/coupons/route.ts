import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";
import { couponInputSchema } from "@/lib/validators";
import { recordAuditLog } from "@/lib/services/audit";

export async function GET() {
  try {
    await requireAdmin("coupons.write");
    const coupons = await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ coupons });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load coupons" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin("coupons.write");
    const body = await request.json();
    const parsed = couponInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid coupon" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const coupon = await prisma.coupon.create({
      data: {
        ...d,
        startsAt: d.startsAt ? new Date(d.startsAt) : null,
        expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
      },
    });
    await recordAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: "COUPON_CREATE",
      entityType: "Coupon",
      entityId: coupon.id,
      newValues: { code: coupon.code },
    });
    return NextResponse.json({ coupon }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create coupon" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin("coupons.write");
    const body = await request.json();
    const id = String(body.id || "");
    const coupon = await prisma.coupon.update({
      where: { id },
      data: { isActive: Boolean(body.isActive) },
    });
    return NextResponse.json({ coupon });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update coupon" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin("coupons.write");
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    await prisma.coupon.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to delete coupon" }, { status: 400 });
  }
}
