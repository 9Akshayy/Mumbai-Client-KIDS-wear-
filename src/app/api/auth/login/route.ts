import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validators";
import {
  checkRateLimit,
  verifyCsrfOrigin,
  verifyPassword,
} from "@/lib/security";
import { getGuestSessionId, setSessionCookie } from "@/lib/auth";
import { mergeGuestCartAndWishlist } from "@/lib/services/cartMerge";
import { recordAuditLog } from "@/lib/services/audit";

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = request.headers.get("x-forwarded-for") || "local";
  const rl = checkRateLimit(`login:${ip}`, 20, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait 15 minutes." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });

    if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "This account has been deactivated. Contact support." },
        { status: 403 }
      );
    }

    const guestSessionId = await getGuestSessionId();
    if (guestSessionId && user.userType === "CUSTOMER") {
      await mergeGuestCartAndWishlist(guestSessionId, user.id);
    }

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      userType: user.userType,
      roleSlug: user.role?.slug ?? null,
    });

    if (user.userType === "ADMIN") {
      await recordAuditLog({
        actorId: user.id,
        actorEmail: user.email,
        action: "ADMIN_LOGIN",
        entityType: "User",
        entityId: user.id,
        ipAddress: ip,
        userAgent: request.headers.get("user-agent"),
      });
    }

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        userType: user.userType,
        roleSlug: user.role?.slug ?? null,
        roleName: user.role?.name ?? null,
      },
    });
  } catch (err: unknown) {
    console.error("Login error:", err);
    const message = err instanceof Error ? err.message : "";
    const name = err instanceof Error ? err.name : "";
    if (
      name === "PrismaClientInitializationError" ||
      message.includes("DATABASE_URL") ||
      message.includes("AUTH_JWT_SECRET") ||
      message.includes("Can't reach database") ||
      message.includes("Environment variable not found") ||
      message.includes("does not exist")
    ) {
      return NextResponse.json(
        {
          error:
            "Server database or session secret is not configured yet. Set DATABASE_URL and AUTH_JWT_SECRET in your hosting Environment variables and redeploy.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Login failed. Please try again." },
      { status: 500 }
    );
  }
}
