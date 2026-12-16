import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validators";
import {
  checkRateLimit,
  generateRandomToken,
  hashPassword,
  hashToken,
  sanitizePlainText,
  verifyCsrfOrigin,
} from "@/lib/security";
import {
  getGuestSessionId,
  setSessionCookie,
} from "@/lib/auth";
import { getAppUrl } from "@/lib/env";
import { sendNotification } from "@/lib/services/notifications";
import { mergeGuestCartAndWishlist } from "@/lib/services/cartMerge";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = request.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const rawVerifyToken = generateRandomToken(24);
    const verifyTokenHash = hashToken(rawVerifyToken);

    const user = await prisma.user.create({
      data: {
        name: sanitizePlainText(parsed.data.name),
        email,
        phone: parsed.data.phone ? sanitizePlainText(parsed.data.phone) : null,
        passwordHash,
        userType: "CUSTOMER",
        profile: {
          create: {
            preferredLanguage: "en",
          },
        },
        authTokens: {
          create: {
            type: "EMAIL_VERIFICATION",
            tokenHash: verifyTokenHash,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
        },
      },
    });

    const guestSessionId = await getGuestSessionId();
    if (guestSessionId) {
      await mergeGuestCartAndWishlist(guestSessionId, user.id);
    }

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      userType: "CUSTOMER",
      roleSlug: null,
    });

    const verifyUrl = `${getAppUrl()}/api/auth/verify-email?token=${rawVerifyToken}`;
    await sendNotification({
      event: "EMAIL_VERIFICATION",
      recipient: user.email,
      subject: "Verify your AVIXO account",
      bodyHtml: `<p>Welcome to AVIXO, ${user.name}!</p><p>Please verify your email address by clicking <a href="${verifyUrl}">Verify Email</a>.</p>`,
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          userType: user.userType,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Registration failed. Please try again." },
      { status: 500 }
    );
  }
}
