import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";
import { categoryInputSchema } from "@/lib/validators";
import { recordAuditLog } from "@/lib/services/audit";

export async function GET(request: Request) {
  try {
    await requireAdmin("products.read");
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get("categoryId");

    if (categoryId) {
      const [assigned, allProducts] = await Promise.all([
        prisma.product.findMany({
          where: { OR: [{ categoryId }, { subcategoryId: categoryId }] },
          select: { id: true, name: true, sku: true, status: true, regularPrice: true },
          orderBy: { name: "asc" },
        }),
        prisma.product.findMany({
          select: { id: true, name: true, sku: true, categoryId: true, subcategoryId: true },
          orderBy: { name: "asc" },
        }),
      ]);
      return NextResponse.json({ assigned, allProducts });
    }

    const categories = await prisma.category.findMany({
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: {
        parent: { select: { id: true, name: true } },
        _count: { select: { products: true, subProducts: true } },
      },
    });
    return NextResponse.json({ categories });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load categories" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin("categories.write");
    const body = await request.json();

    // Assign product to category
    if (body.action === "ASSIGN_PRODUCT") {
      const productId = String(body.productId || "");
      const categoryId = String(body.categoryId || "");
      const cat = await prisma.category.findUnique({ where: { id: categoryId } });
      if (!cat) {
        return NextResponse.json({ error: "Category not found" }, { status: 404 });
      }
      await prisma.product.update({
        where: { id: productId },
        data: cat.parentId
          ? { categoryId: cat.parentId, subcategoryId: cat.id }
          : { categoryId: cat.id, subcategoryId: null },
      });
      return NextResponse.json({ ok: true });
    }

    const parsed = categoryInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid category" },
        { status: 400 }
      );
    }

    const cat = await prisma.category.create({
      data: {
        ...parsed.data,
        parentId: parsed.data.parentId || null,
        genderTarget: parsed.data.genderTarget || null,
      },
    });
    await recordAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: "CATEGORY_CREATE",
      entityType: "Category",
      entityId: cat.id,
      newValues: cat,
    });
    revalidatePath("/", "layout");
    return NextResponse.json({ category: cat }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create category" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin("categories.write");
    const body = await request.json();
    const id = String(body.id || "");
    if (!id) {
      return NextResponse.json({ error: "Category id required" }, { status: 400 });
    }
    const parsed = categoryInputSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid category data" }, { status: 400 });
    }
    const cat = await prisma.category.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.parentId === "" ? { parentId: null } : {}),
      },
    });
    await recordAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: "CATEGORY_UPDATE",
      entityType: "Category",
      entityId: cat.id,
    });
    revalidatePath("/", "layout");
    return NextResponse.json({ category: cat });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update category" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin("categories.write");
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Category id required" }, { status: 400 });
    }
    await prisma.category.delete({ where: { id } });
    await recordAuditLog({
      actorId: admin.id,
      actorEmail: admin.email,
      action: "CATEGORY_DELETE",
      entityType: "Category",
      entityId: id,
    });
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Cannot delete category that contains products." },
      { status: 400 }
    );
  }
}
