import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";

const courierSchema = z.object({
  name: z.string().trim().min(2).max(80),
  code: z.string().trim().min(2).max(30).toUpperCase(),
  trackingBaseUrl: z.string().trim().optional().nullable(),
  baseRate: z.number().int().min(0).default(99),
  isPreferred: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export async function GET() {
  try {
    await requireAdmin("shipments.write");
    const couriers = await prisma.courierPartner.findMany({
      orderBy: [{ isPreferred: "desc" }, { name: "asc" }],
    });
    return NextResponse.json({ couriers });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load couriers" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin("shipments.write");
    const body = await request.json();
    const parsed = courierSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid courier partner" },
        { status: 400 }
      );
    }

    const courier = await prisma.courierPartner.create({
      data: parsed.data,
    });
    return NextResponse.json({ courier }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to add courier partner" },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin("shipments.write");
    const body = await request.json();
    const id = String(body.id || "");
    const courier = await prisma.courierPartner.update({
      where: { id },
      data: {
        ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
        ...(typeof body.isPreferred === "boolean"
          ? { isPreferred: body.isPreferred }
          : {}),
        ...(body.baseRate !== undefined ? { baseRate: Number(body.baseRate) } : {}),
      },
    });
    return NextResponse.json({ courier });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update courier" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin("shipments.write");
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    await prisma.courierPartner.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to delete courier" }, { status: 400 });
  }
}
