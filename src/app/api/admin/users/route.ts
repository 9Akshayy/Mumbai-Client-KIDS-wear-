import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";
import { hashPassword } from "@/lib/security";

const createAdminUserSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8),
  roleId: z.string().min(1),
});

export async function GET() {
  try {
    await requireAdmin("users.write");
    const [users, roles] = await Promise.all([
      prisma.user.findMany({
        where: { userType: "ADMIN" },
        select: {
          id: true,
          name: true,
          email: true,
          isActive: true,
          roleId: true,
          role: { select: { id: true, name: true, slug: true } },
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.adminRole.findMany({ orderBy: { name: "asc" } }),
    ]);
    return NextResponse.json({ users, roles });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load admin users" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin("users.write");
    const body = await request.json();
    const parsed = createAdminUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid user details" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email: parsed.data.email },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Email already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const created = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash,
        userType: "ADMIN",
        roleId: parsed.data.roleId,
        isActive: true,
        emailVerified: new Date(),
      },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        role: true,
      },
    });
    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create admin user" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const current = await requireAdmin("users.write");
    const body = await request.json();
    const id = String(body.id || "");
    if (id === current.id && body.isActive === false) {
      return NextResponse.json(
        { error: "You cannot deactivate your own admin account" },
        { status: 400 }
      );
    }
    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(body.roleId ? { roleId: String(body.roleId) } : {}),
        ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
      },
      select: { id: true, isActive: true, role: true },
    });
    return NextResponse.json({ user: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update admin user" }, { status: 400 });
  }
}
