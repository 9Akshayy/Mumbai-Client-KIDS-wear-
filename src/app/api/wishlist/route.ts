import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, getOrCreateGuestSessionId } from "@/lib/auth";

async function resolveWishlist(createIfMissing = true) {
  const user = await getCurrentUser();
  if (user) {
    let wl = await prisma.wishlist.findUnique({ where: { userId: user.id } });
    if (!wl && createIfMissing) {
      wl = await prisma.wishlist.create({ data: { userId: user.id } });
    }
    return wl;
  }

  const guestSessionId = await getOrCreateGuestSessionId();
  let wl = await prisma.wishlist.findUnique({ where: { guestSessionId } });
  if (!wl && createIfMissing) {
    wl = await prisma.wishlist.create({ data: { guestSessionId } });
  }
  return wl;
}

export async function GET() {
  const wl = await resolveWishlist(false);
  if (!wl) {
    return NextResponse.json({ items: [] });
  }

  const items = await prisma.wishlistItem.findMany({
    where: { wishlistId: wl.id },
    include: {
      product: {
        include: {
          images: { orderBy: { sortOrder: "asc" } },
          variants: {
            where: { isActive: true },
            include: { size: true, colour: true, inventory: true },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const productId = String(body.productId || "");
  const variantId = body.variantId ? String(body.variantId) : null;
  if (!productId) {
    return NextResponse.json({ error: "productId is required" }, { status: 400 });
  }

  const wl = await resolveWishlist(true);
  if (!wl) {
    return NextResponse.json({ error: "Wishlist unavailable" }, { status: 500 });
  }

  const existing = await prisma.wishlistItem.findUnique({
    where: {
      wishlistId_productId: {
        wishlistId: wl.id,
        productId,
      },
    },
  });

  if (existing && body.toggle !== false) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
    return NextResponse.json({ saved: false });
  }

  await prisma.wishlistItem.upsert({
    where: {
      wishlistId_productId: {
        wishlistId: wl.id,
        productId,
      },
    },
    update: { variantId },
    create: {
      wishlistId: wl.id,
      productId,
      variantId,
    },
  });

  return NextResponse.json({ saved: true });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const productId = searchParams.get("productId");
  const wl = await resolveWishlist(false);
  if (!wl || !productId) {
    return NextResponse.json({ ok: true });
  }

  await prisma.wishlistItem.deleteMany({
    where: { wishlistId: wl.id, productId },
  });
  return NextResponse.json({ ok: true });
}
