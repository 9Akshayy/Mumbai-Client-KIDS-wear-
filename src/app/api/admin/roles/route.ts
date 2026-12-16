import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin("roles.write");
    const [roles, permissions] = await Promise.all([
      prisma.adminRole.findMany({
        include: {
          permissions: { include: { permission: true } },
          _count: { select: { users: true } },
        },
        orderBy: { name: "asc" },
      }),
      prisma.permission.findMany({ orderBy: [{ module: "asc" }, { key: "asc" }] }),
    ]);
    return NextResponse.json({ roles, permissions });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load roles" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin("roles.write");
    const body = await request.json();
    const roleId = String(body.roleId || "");
    const permissionIds: string[] = Array.isArray(body.permissionIds)
      ? body.permissionIds.map(String)
      : [];

    const role = await prisma.adminRole.findUnique({ where: { id: roleId } });
    if (!role) {
      return NextResponse.json({ error: "Role not found" }, { status: 404 });
    }
    if (role.slug === "super-admin") {
      return NextResponse.json(
        { error: "Super Admin permissions cannot be restricted." },
        { status: 400 }
      );
    }

    await prisma.$transaction([
      prisma.rolePermission.deleteMany({ where: { roleId } }),
      prisma.rolePermission.createMany({
        data: permissionIds.map((pid) => ({ roleId, permissionId: pid })),
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update role permissions" }, { status: 400 });
  }
}
