import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth";
import { bannerInputSchema } from "@/lib/validators";

export async function GET() {
  try {
    await requireAdmin("banners.write");
    const banners = await prisma.banner.findMany({
      orderBy: [{ placement: "asc" }, { sortOrder: "asc" }],
    });
    return NextResponse.json({ banners });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load banners" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin("banners.write");
    const body = await request.json();
    const parsed = bannerInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid banner" },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const banner = await prisma.banner.create({
      data: {
        ...d,
        startsAt: d.startsAt ? new Date(d.startsAt) : null,
        endsAt: d.endsAt ? new Date(d.endsAt) : null,
      },
    });
    revalidatePath("/", "layout");
    return NextResponse.json({ banner }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create banner" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin("banners.write");
    const body = await request.json();
    const id = String(body.id || "");
    const parsed = bannerInputSchema.partial().safeParse(body);
    if (!id || !parsed.success) {
      return NextResponse.json({ error: "Invalid banner update" }, { status: 400 });
    }
    const banner = await prisma.banner.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.startsAt ? { startsAt: new Date(parsed.data.startsAt) } : {}),
        ...(parsed.data.endsAt ? { endsAt: new Date(parsed.data.endsAt) } : {}),
      },
    });
    revalidatePath("/", "layout");
    return NextResponse.json({ banner });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update banner" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin("banners.write");
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    await prisma.banner.delete({ where: { id } });
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to delete banner" }, { status: 400 });
  }
}
