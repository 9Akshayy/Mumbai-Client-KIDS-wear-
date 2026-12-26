import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const hasDatabaseUrl = Boolean(process.env.DATABASE_URL?.trim());
  const hasJwtSecret = Boolean(process.env.AUTH_JWT_SECRET?.trim());

  let dbConnected = false;
  let schemaReady = false;
  let productCount = 0;
  let adminCount = 0;
  let dbErrorCode: string | null = null;

  if (hasDatabaseUrl) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbConnected = true;
      productCount = await prisma.product.count();
      adminCount = await prisma.user.count({ where: { userType: "ADMIN" } });
      schemaReady = true;
    } catch (err: unknown) {
      const e = err as { code?: string; message?: string };
      dbErrorCode = e?.code || "DB_ERROR";
    }
  }

  return NextResponse.json(
    {
      status: dbConnected && schemaReady && hasJwtSecret ? "ok" : "degraded",
      hasDatabaseUrl,
      hasJwtSecret,
      dbConnected,
      schemaReady,
      productCount,
      adminCount,
      dbErrorCode,
    },
    { status: 200 }
  );
}
