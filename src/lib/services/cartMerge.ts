import { prisma } from "@/lib/prisma";

export async function mergeGuestCartAndWishlist(
  guestSessionId: string,
  userId: string
) {
  // Merge Cart
  const guestCart = await prisma.cart.findUnique({
    where: { guestSessionId },
    include: { items: true },
  });
  if (guestCart && guestCart.items.length > 0) {
    let userCart = await prisma.cart.findFirst({ where: { userId } });
    if (!userCart) {
      userCart = await prisma.cart.create({ data: { userId } });
    }
    for (const item of guestCart.items) {
      await prisma.cartItem.upsert({
        where: {
          cartId_variantId: {
            cartId: userCart.id,
            variantId: item.variantId,
          },
        },
        update: {
          quantity: { increment: item.quantity },
        },
        create: {
          cartId: userCart.id,
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
        },
      });
    }
    if (guestCart.couponCode && !userCart.couponCode) {
      await prisma.cart.update({
        where: { id: userCart.id },
        data: { couponCode: guestCart.couponCode },
      });
    }
    await prisma.cart.delete({ where: { id: guestCart.id } });
  }

  // Merge Wishlist
  const guestWishlist = await prisma.wishlist.findUnique({
    where: { guestSessionId },
    include: { items: true },
  });
  if (guestWishlist && guestWishlist.items.length > 0) {
    let userWishlist = await prisma.wishlist.findUnique({ where: { userId } });
    if (!userWishlist) {
      userWishlist = await prisma.wishlist.create({ data: { userId } });
    }
    for (const w of guestWishlist.items) {
      await prisma.wishlistItem.upsert({
        where: {
          wishlistId_productId: {
            wishlistId: userWishlist.id,
            productId: w.productId,
          },
        },
        update: {},
        create: {
          wishlistId: userWishlist.id,
          productId: w.productId,
          variantId: w.variantId,
        },
      });
    }
    await prisma.wishlist.delete({ where: { id: guestWishlist.id } });
  }
}
