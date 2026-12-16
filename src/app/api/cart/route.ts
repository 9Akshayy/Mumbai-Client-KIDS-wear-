import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cartAddSchema, cartUpdateSchema } from "@/lib/validators";
import {
  getCurrentUser,
  getOrCreateGuestSessionId,
} from "@/lib/auth";
import { calculateOrderPricing } from "@/lib/services/pricing";

async function resolveCart(createIfMissing = true) {
  const user = await getCurrentUser();
  if (user) {
    let cart = await prisma.cart.findFirst({
      where: { userId: user.id },
      include: { items: true },
    });
    if (!cart && createIfMissing) {
      cart = await prisma.cart.create({
        data: { userId: user.id },
        include: { items: true },
      });
    }
    return { cart, user };
  }

  const guestSessionId = await getOrCreateGuestSessionId();
  let cart = await prisma.cart.findUnique({
    where: { guestSessionId },
    include: { items: true },
  });
  if (!cart && createIfMissing) {
    cart = await prisma.cart.create({
      data: { guestSessionId },
      include: { items: true },
    });
  }
  return { cart, user: null };
}

async function formatCartResponse(
  cart: { id: string; couponCode: string | null; items: Array<{ id: string; variantId: string; quantity: number }> } | null,
  userId?: string | null,
  email?: string | null,
  paymentMethod: "RAZORPAY" | "COD" = "RAZORPAY",
  shippingMethod: "STANDARD" | "EXPRESS" = "STANDARD"
) {
  if (!cart || cart.items.length === 0) {
    const emptyPricing = await calculateOrderPricing({
      rawItems: [],
      paymentMethod,
      shippingMethod,
    });
    return {
      cartId: cart?.id ?? null,
      items: [],
      pricing: emptyPricing,
    };
  }

  const pricing = await calculateOrderPricing({
    rawItems: cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
    couponCode: cart.couponCode,
    paymentMethod,
    shippingMethod,
    userId,
    email,
  });

  const itemIdByVariant = new Map(cart.items.map((i) => [i.variantId, i.id]));
  const itemsWithId = pricing.items.map((pi) => ({
    ...pi,
    id: itemIdByVariant.get(pi.variantId) || pi.variantId,
  }));

  return {
    cartId: cart.id,
    items: itemsWithId,
    pricing,
  };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const paymentMethod =
      searchParams.get("paymentMethod") === "COD" ? "COD" : "RAZORPAY";
    const shippingMethod =
      searchParams.get("shippingMethod") === "EXPRESS" ? "EXPRESS" : "STANDARD";

    const { cart, user } = await resolveCart(false);
    const payload = await formatCartResponse(
      cart,
      user?.id,
      user?.email,
      paymentMethod,
      shippingMethod
    );
    return NextResponse.json(payload);
  } catch (err) {
    console.error("GET /api/cart error:", err);
    return NextResponse.json({ error: "Failed to load bag" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = cartAddSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid cart item" },
        { status: 400 }
      );
    }

    const variant = await prisma.productVariant.findUnique({
      where: { id: parsed.data.variantId },
      include: { inventory: true, product: true },
    });

    if (!variant || !variant.isActive || variant.product.status !== "PUBLISHED") {
      return NextResponse.json(
        { error: "Selected product variant is unavailable" },
        { status: 404 }
      );
    }

    const available = variant.inventory
      ? Math.max(0, variant.inventory.stockQty - variant.inventory.reservedQty)
      : 0;

    const { cart, user } = await resolveCart(true);
    if (!cart) {
      return NextResponse.json({ error: "Could not initialize cart" }, { status: 500 });
    }

    const existingItem = cart.items.find((i) => i.variantId === variant.id);
    const desiredQty = (existingItem?.quantity || 0) + parsed.data.quantity;

    if (desiredQty > available) {
      return NextResponse.json(
        {
          error:
            available === 0
              ? "This size/colour combination is currently out of stock."
              : `Only ${available} unit(s) available in stock.`,
        },
        { status: 409 }
      );
    }

    await prisma.cartItem.upsert({
      where: {
        cartId_variantId: {
          cartId: cart.id,
          variantId: variant.id,
        },
      },
      update: { quantity: desiredQty },
      create: {
        cartId: cart.id,
        productId: variant.productId,
        variantId: variant.id,
        quantity: parsed.data.quantity,
      },
    });

    const refreshed = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: { items: true },
    });

    const payload = await formatCartResponse(refreshed, user?.id, user?.email);
    return NextResponse.json(payload);
  } catch (err) {
    console.error("POST /api/cart error:", err);
    return NextResponse.json({ error: "Failed to add to bag" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();

    // Handle coupon apply/remove via PATCH
    if ("couponCode" in body) {
      const { cart, user } = await resolveCart(true);
      if (!cart) {
        return NextResponse.json({ error: "Cart not found" }, { status: 404 });
      }
      const nextCode = body.couponCode
        ? String(body.couponCode).trim().toUpperCase()
        : null;
      const updated = await prisma.cart.update({
        where: { id: cart.id },
        data: { couponCode: nextCode },
        include: { items: true },
      });
      const payload = await formatCartResponse(updated, user?.id, user?.email);
      if (nextCode && payload.pricing.couponError) {
        // Revert invalid coupon on cart so stale errors don't persist
        await prisma.cart.update({
          where: { id: cart.id },
          data: { couponCode: null },
        });
        return NextResponse.json(
          { error: payload.pricing.couponError, ...payload },
          { status: 400 }
        );
      }
      return NextResponse.json(payload);
    }

    const parsed = cartUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update" },
        { status: 400 }
      );
    }

    const { cart, user } = await resolveCart(false);
    if (!cart) {
      return NextResponse.json({ error: "Bag not found" }, { status: 404 });
    }

    const item = cart.items.find((i) => i.id === parsed.data.itemId);
    if (!item) {
      return NextResponse.json({ error: "Item not found in bag" }, { status: 404 });
    }

    if (parsed.data.quantity === 0) {
      await prisma.cartItem.delete({ where: { id: item.id } });
    } else {
      const targetVariantId = parsed.data.variantId || item.variantId;
      const variant = await prisma.productVariant.findUnique({
        where: { id: targetVariantId },
        include: { inventory: true },
      });
      const available = variant?.inventory
        ? Math.max(0, variant.inventory.stockQty - variant.inventory.reservedQty)
        : 0;
      const targetQty = parsed.data.quantity ?? item.quantity;

      if (targetQty > available) {
        return NextResponse.json(
          { error: `Only ${available} unit(s) available in stock.` },
          { status: 409 }
        );
      }

      if (targetVariantId !== item.variantId) {
        const duplicate = cart.items.find((i) => i.variantId === targetVariantId);
        if (duplicate) {
          await prisma.$transaction([
            prisma.cartItem.update({
              where: { id: duplicate.id },
              data: { quantity: Math.min(available, duplicate.quantity + targetQty) },
            }),
            prisma.cartItem.delete({ where: { id: item.id } }),
          ]);
        } else {
          await prisma.cartItem.update({
            where: { id: item.id },
            data: { variantId: targetVariantId, quantity: targetQty },
          });
        }
      } else {
        await prisma.cartItem.update({
          where: { id: item.id },
          data: { quantity: targetQty },
        });
      }
    }

    const refreshed = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: { items: true },
    });
    const payload = await formatCartResponse(refreshed, user?.id, user?.email);
    return NextResponse.json(payload);
  } catch (err) {
    console.error("PATCH /api/cart error:", err);
    return NextResponse.json({ error: "Failed to update bag" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const itemId = searchParams.get("itemId");
  const { cart, user } = await resolveCart(false);
  if (!cart) {
    return NextResponse.json({ items: [], pricing: null });
  }

  if (itemId) {
    await prisma.cartItem.deleteMany({
      where: { id: itemId, cartId: cart.id },
    });
  } else {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  }

  const refreshed = await prisma.cart.findUnique({
    where: { id: cart.id },
    include: { items: true },
  });
  const payload = await formatCartResponse(refreshed, user?.id, user?.email);
  return NextResponse.json(payload);
}
