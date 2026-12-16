import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("customers.read");
    const { id } = await context.params;

    const customer = await prisma.user.findFirst({
      where: { id, userType: "CUSTOMER" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        emailVerified: true,
        createdAt: true,
        profile: true,
        addresses: { orderBy: { isDefault: "desc" } },
        orders: {
          include: { items: true, shipments: true },
          orderBy: { createdAt: "desc" },
        },
        returnRequests: {
          include: { order: { select: { orderNumber: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    return NextResponse.json({ customer });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to load customer profile" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("customers.write");
    const { id } = await context.params;
    const body = await request.json();

    if (typeof body.notes === "string") {
      await prisma.customerProfile.upsert({
        where: { userId: id },
        create: { userId: id, notes: body.notes },
        update: { notes: body.notes },
      });
    }
    if (typeof body.isActive === "boolean") {
      await prisma.user.update({
        where: { id },
        data: { isActive: body.isActive },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to update customer profile" },
      { status: 400 }
    );
  }
}
