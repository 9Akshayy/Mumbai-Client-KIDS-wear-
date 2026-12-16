import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sanitizePlainText } from "@/lib/security";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().max(20).optional().nullable(),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(2000),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid message details" },
      { status: 400 }
    );
  }

  await prisma.contactMessage.create({
    data: {
      name: sanitizePlainText(parsed.data.name),
      email: parsed.data.email,
      phone: parsed.data.phone ? sanitizePlainText(parsed.data.phone) : null,
      subject: sanitizePlainText(parsed.data.subject),
      message: sanitizePlainText(parsed.data.message),
    },
  });

  return NextResponse.json({
    ok: true,
    message: "Thank you for reaching out. Our Mumbai concierge team will respond within 24 hours.",
  });
}
