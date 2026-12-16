import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireUser } from "@/lib/auth";
import { indianPhoneRegex } from "@/lib/validators";
import { sanitizePlainText } from "@/lib/security";

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .regex(indianPhoneRegex, "Valid 10-digit Indian mobile required")
    .optional()
    .or(z.literal("")),
  marketingOptIn: z.boolean().optional(),
  whatsappOptIn: z.boolean().optional(),
});

export async function GET() {
  try {
    const authUser = await requireUser();
    const user = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        emailVerified: true,
        createdAt: true,
        profile: true,
      },
    });
    return NextResponse.json({ user });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const authUser = await requireUser();
    const body = await request.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile data" },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: authUser.id },
      data: {
        name: sanitizePlainText(parsed.data.name),
        phone: parsed.data.phone ? sanitizePlainText(parsed.data.phone) : null,
        profile: {
          upsert: {
            create: {
              marketingOptIn: parsed.data.marketingOptIn ?? false,
              whatsappOptIn: parsed.data.whatsappOptIn ?? false,
            },
            update: {
              ...(parsed.data.marketingOptIn !== undefined
                ? { marketingOptIn: parsed.data.marketingOptIn }
                : {}),
              ...(parsed.data.whatsappOptIn !== undefined
                ? { whatsappOptIn: parsed.data.whatsappOptIn }
                : {}),
            },
          },
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        profile: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
