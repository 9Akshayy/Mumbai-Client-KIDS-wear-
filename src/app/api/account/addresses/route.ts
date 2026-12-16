import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { addressSchema } from "@/lib/validators";
import { sanitizePlainText } from "@/lib/security";

export async function GET() {
  try {
    const user = await requireUser();
    const addresses = await prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ addresses });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load addresses" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const parsed = addressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid address" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const address = await prisma.$transaction(async (tx) => {
      if (d.isDefault) {
        await tx.address.updateMany({
          where: { userId: user.id },
          data: { isDefault: false },
        });
      }
      return tx.address.create({
        data: {
          userId: user.id,
          label: sanitizePlainText(d.label || "Home"),
          fullName: sanitizePlainText(d.fullName),
          phone: sanitizePlainText(d.phone),
          houseNumber: sanitizePlainText(d.houseNumber),
          street: sanitizePlainText(d.street),
          landmark: d.landmark ? sanitizePlainText(d.landmark) : null,
          city: sanitizePlainText(d.city),
          state: sanitizePlainText(d.state),
          pincode: d.pincode,
          country: "India",
          isDefault: d.isDefault,
        },
      });
    });

    return NextResponse.json({ address }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to save address" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Address ID required" }, { status: 400 });
    }
    await prisma.address.deleteMany({ where: { id, userId: user.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to delete address" }, { status: 500 });
  }
}
