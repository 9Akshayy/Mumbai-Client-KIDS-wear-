import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { forgotPasswordSchema, resetPasswordSchema } from "@/lib/validators";
import {
  checkRateLimit,
  generateRandomToken,
  hashPassword,
  hashToken,
} from "@/lib/security";
import { getAppUrl } from "@/lib/env";
import { sendNotification } from "@/lib/services/notifications";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`forgot:${ip}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many password reset requests. Please try later." },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Valid email required" },
      { status: 400 }
    );
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
  });

  if (user && user.isActive) {
    const rawToken = generateRandomToken(24);
    await prisma.authToken.create({
      data: {
        userId: user.id,
        type: "PASSWORD_RESET",
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    const resetUrl = `${getAppUrl()}/forgot-password?token=${rawToken}`;
    await sendNotification({
      event: "PASSWORD_RESET",
      recipient: user.email,
      subject: "Reset your AVIXO password",
      bodyHtml: `<p>Hello ${user.name},</p><p>Reset your password using this link: <a href="${resetUrl}">${resetUrl}</a></p>`,
      templateKey: "password_reset",
      variables: {
        brandName: "AVIXO",
        customerName: user.name,
        resetUrl,
      },
    });
  }

  // Always return generic success to prevent email enumeration
  return NextResponse.json({
    message:
      "If an account exists for that email, a password reset link has been sent.",
  });
}

export async function PUT(request: Request) {
  const body = await request.json().catch(() => ({}));
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid reset request" },
      { status: 400 }
    );
  }

  const tokenHash = hashToken(parsed.data.token);
  const authToken = await prisma.authToken.findUnique({
    where: { tokenHash },
  });

  if (
    !authToken ||
    authToken.type !== "PASSWORD_RESET" ||
    authToken.usedAt !== null ||
    authToken.expiresAt < new Date()
  ) {
    return NextResponse.json(
      { error: "Reset link is invalid or has expired." },
      { status: 400 }
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: authToken.userId },
      data: { passwordHash },
    }),
    prisma.authToken.update({
      where: { id: authToken.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return NextResponse.json({ message: "Password updated successfully." });
}
