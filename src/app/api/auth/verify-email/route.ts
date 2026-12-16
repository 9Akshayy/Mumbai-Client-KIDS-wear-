import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/security";
import { getAppUrl } from "@/lib/env";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");
  if (!token) {
    return NextResponse.redirect(`${getAppUrl()}/login?verified=0`);
  }

  const authToken = await prisma.authToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });

  if (
    !authToken ||
    authToken.type !== "EMAIL_VERIFICATION" ||
    authToken.usedAt !== null ||
    authToken.expiresAt < new Date()
  ) {
    return NextResponse.redirect(`${getAppUrl()}/login?verified=0`);
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: authToken.userId },
      data: { emailVerified: new Date() },
    }),
    prisma.authToken.update({
      where: { id: authToken.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return NextResponse.redirect(`${getAppUrl()}/account?verified=1`);
}
