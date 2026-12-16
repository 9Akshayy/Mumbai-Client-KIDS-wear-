import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkoutCreateSchema } from "@/lib/validators";
import { getCurrentUser, getGuestSessionId } from "@/lib/auth";
import { calculateOrderPricing } from "@/lib/services/pricing";
import {
  commitReservedStockTx,
  reserveStockTx,
  StockConflictError,
} from "@/lib/services/inventory";
import { createRazorpayOrder } from "@/lib/services/payment";
import { getRazorpayConfig } from "@/lib/env";
import { sanitizePlainText, verifyCsrfOrigin } from "@/lib/security";
import { sendNotification } from "@/lib/services/notifications";
import { checkPincodeServiceability } from "@/lib/services/shipping";

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `LL-${datePart}-${rand}`;
}

export async function POST(request: Request) {
  if (!verifyCsrfOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = checkoutCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid checkout details" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const user = await getCurrentUser();
    const guestSessionId = user ? null : await getGuestSessionId();

    const cart = user
      ? await prisma.cart.findFirst({ where: { userId: user.id }, include: { items: true } })
      : guestSessionId
      ? await prisma.cart.findUnique({ where: { guestSessionId }, include: { items: true } })
      : null;

    if (!cart || cart.items.length === 0) {
      return NextResponse.json(
        { error: "Your shopping bag is empty." },
        { status: 400 }
      );
    }

    const settings = await prisma.storeSettings.findUnique({
      where: { id: "default" },
    });

    if (data.paymentMethod === "COD" && settings && !settings.codEnabled) {
      return NextResponse.json(
        { error: "Cash on Delivery is currently disabled." },
        { status: 400 }
      );
    }

    if (data.paymentMethod === "RAZORPAY" && !getRazorpayConfig().isConfigured) {
      return NextResponse.json(
        {
          error:
            "Razorpay API keys (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are not configured on the server. Please configure them in .env or select Cash on Delivery.",
          code: "PAYMENT_GATEWAY_UNCONFIGURED",
        },
        { status: 503 }
      );
    }

    const couponToApply = data.couponCode ?? cart.couponCode ?? null;
    const pricing = await calculateOrderPricing({
      rawItems: cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      couponCode: couponToApply,
      paymentMethod: data.paymentMethod,
      shippingMethod: data.shippingMethod,
      userId: user?.id,
      email: data.email,
    });

    if (pricing.items.length === 0) {
      return NextResponse.json(
        { error: "No valid published items found in your bag." },
        { status: 400 }
      );
    }

    if (couponToApply && pricing.couponError) {
      return NextResponse.json({ error: pricing.couponError }, { status: 400 });
    }

    const serviceability = await checkPincodeServiceability(
      data.shippingAddress.pincode,
      data.paymentMethod === "COD"
    );
    if (!serviceability.serviceable) {
      return NextResponse.json(
        { error: serviceability.message },
        { status: 400 }
      );
    }

    const orderNumber = generateOrderNumber();
    const billingAddr = data.billingSameAsShipping
      ? data.shippingAddress
      : data.billingAddress || data.shippingAddress;

    const result = await prisma.$transaction(async (tx) => {
      // 1. Lock and reserve stock atomically
      await reserveStockTx(
        tx,
        pricing.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        orderNumber,
        user?.id
      );

      // 2. If COD, immediately deduct reserved stock on confirmed COD order
      if (data.paymentMethod === "COD") {
        await commitReservedStockTx(
          tx,
          pricing.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          orderNumber,
          user?.id
        );
      }

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId: user?.id ?? null,
          guestEmail: user ? null : data.email,
          guestPhone: user ? null : data.phone,
          customerName: sanitizePlainText(data.customerName),
          status: data.paymentMethod === "COD" ? "CONFIRMED" : "PAYMENT_PENDING",
          paymentMethod: data.paymentMethod,
          paymentStatus: data.paymentMethod === "COD" ? "COD_PENDING" : "PENDING",
          subtotal: pricing.subtotal,
          productDiscount: pricing.productDiscount,
          couponCode: pricing.couponCode,
          couponDiscount: pricing.couponDiscount,
          shippingCharge: pricing.shippingCharge,
          codFee: pricing.codFee,
          taxAmount: pricing.taxAmount,
          totalAmount: pricing.totalAmount,
          shippingAddress: data.shippingAddress as object,
          billingAddress: billingAddr as object,
          shippingMethodName:
            data.shippingMethod === "EXPRESS"
              ? "Express Air Delivery"
              : "Standard Delivery",
          deliveryInstructions: data.deliveryInstructions
            ? sanitizePlainText(data.deliveryInstructions)
            : null,
          estimatedDelivery: serviceability.estimatedDeliveryDate,
          stockPolicyApplied: data.paymentMethod === "COD" ? "DEDUCTED" : "RESERVED",
          items: {
            create: pricing.items.map((i) => ({
              productId: i.productId,
              variantId: i.variantId,
              productName: i.productName,
              productSlug: i.productSlug,
              sku: i.sku,
              sizeName: i.sizeName,
              colourName: i.colourName,
              imageUrl: i.imageUrl,
              regularPrice: i.regularPrice,
              unitPrice: i.effectiveUnitPrice,
              costPrice: i.costPrice,
              taxRate: i.taxRate,
              quantity: i.quantity,
              totalPrice: i.lineTotal,
            })),
          },
        },
        include: { items: true },
      });

      if (pricing.couponCode && pricing.couponDiscount > 0) {
        const coupon = await tx.coupon.findUnique({
          where: { code: pricing.couponCode },
        });
        if (coupon) {
          await tx.coupon.update({
            where: { id: coupon.id },
            data: { usedCount: { increment: 1 } },
          });
          await tx.couponUsage.create({
            data: {
              couponId: coupon.id,
              userId: user?.id ?? null,
              email: data.email,
              orderId: order.id,
              discount: pricing.couponDiscount,
            },
          });
        }
      }

      if (data.paymentMethod === "COD") {
        await tx.payment.create({
          data: {
            orderId: order.id,
            provider: "COD",
            method: "COD",
            status: "COD_PENDING",
            amount: order.totalAmount,
          },
        });
        await tx.shipment.create({
          data: {
            orderId: order.id,
            provider: "MANUAL",
            status: "CONFIRMED_PENDING_DISPATCH",
            events: [
              {
                status: "CONFIRMED",
                note: "COD order confirmed and queued for packing",
                timestamp: new Date().toISOString(),
              },
            ],
          },
        });
        // Clear cart immediately for confirmed COD orders
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
        await tx.cart.update({
          where: { id: cart.id },
          data: { couponCode: null },
        });
      }

      return order;
    });

    if (data.paymentMethod === "COD") {
      await Promise.all([
        sendNotification({
          event: "ORDER_CONFIRMATION",
          recipient: data.email,
          subject: `Order ${result.orderNumber} Confirmed`,
          bodyHtml: `<p>Thank you ${result.customerName}! Your Cash on Delivery order <strong>${result.orderNumber}</strong> for ₹${result.totalAmount.toLocaleString("en-IN")} is confirmed.</p>`,
          templateKey: "order_confirmation",
          variables: {
            brandName: settings?.brandName || "AVIXO",
            orderNumber: result.orderNumber,
            customerName: result.customerName,
            totalAmount: result.totalAmount,
          },
          metadata: { phone: data.phone, orderId: result.id },
        }),
        sendNotification({
          event: "ADMIN_NEW_ORDER",
          recipient: settings?.contactEmail || "care@avixo.in",
          subject: `[New COD Order] ${result.orderNumber} — ₹${result.totalAmount}`,
          bodyHtml: `<p>New COD order ${result.orderNumber} placed by ${result.customerName}.</p>`,
          templateKey: "admin_new_order",
          variables: {
            orderNumber: result.orderNumber,
            customerName: result.customerName,
            totalAmount: result.totalAmount,
            paymentMethod: "COD",
          },
        }),
      ]);

      return NextResponse.json({
        order: result,
        paymentMethod: "COD",
        redirectUrl: `/account/orders/${result.id}?placed=1`,
      });
    }

    // Create Razorpay order on server
    const rzp = await createRazorpayOrder({
      amountInRupees: result.totalAmount,
      receipt: result.orderNumber,
      notes: {
        orderId: result.id,
        orderNumber: result.orderNumber,
      },
    });

    await prisma.payment.create({
      data: {
        orderId: result.id,
        provider: "RAZORPAY",
        method: "RAZORPAY",
        status: "PENDING",
        amount: result.totalAmount,
        razorpayOrderId: rzp.razorpayOrderId,
      },
    });

    return NextResponse.json({
      order: result,
      paymentMethod: "RAZORPAY",
      razorpay: {
        keyId: rzp.keyId,
        orderId: rzp.razorpayOrderId,
        amount: rzp.amountPaise,
        currency: rzp.currency,
        name: settings?.brandName || "AVIXO",
        description: `Order ${result.orderNumber}`,
        prefill: {
          name: result.customerName,
          email: data.email,
          contact: data.phone,
        },
      },
    });
  } catch (err) {
    if (err instanceof StockConflictError) {
      return NextResponse.json(
        {
          error: err.message,
          code: "STOCK_CONFLICT",
          variantId: err.variantId,
          available: err.available,
        },
        { status: 409 }
      );
    }
    console.error("POST /api/checkout error:", err);
    return NextResponse.json(
      { error: "Unable to complete checkout. Please try again." },
      { status: 500 }
    );
  }
}
