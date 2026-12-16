import { describe, it, expect, beforeAll, afterAll } from "vitest";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  verifyPassword,
  validateUploadedImageBuffer,
  checkRateLimit,
  clearRateLimitsForTest,
} from "@/lib/security";
import { calculateOrderPricing } from "@/lib/services/pricing";
import {
  reserveStockTx,
  commitReservedStockTx,
  releaseReservedStockTx,
  StockConflictError,
} from "@/lib/services/inventory";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "@/lib/services/payment";

describe("AVIXO Core E-Commerce & Security Integration Tests", () => {
  let testVariantId = "";
  let testCustomerId = "";
  let initialStock = 0;

  beforeAll(async () => {
    const variant = await prisma.productVariant.findFirst({
      where: { sku: "LL-BOY-002-BLU-7Y" },
      include: { inventory: true },
    });
    if (!variant || !variant.inventory) {
      throw new Error("Seeded test variant LL-BOY-002-BLU-7Y not found. Run prisma seed first.");
    }
    testVariantId = variant.id;
    initialStock = variant.inventory.stockQty;

    const email = `vitest-parent-${Date.now()}@example.com`;
    const user = await prisma.user.create({
      data: {
        name: "Test Parent",
        email,
        passwordHash: await hashPassword("StrongPass123"),
        userType: "CUSTOMER",
      },
    });
    testCustomerId = user.id;
  });

  afterAll(async () => {
    if (testVariantId) {
      await prisma.inventory.update({
        where: { variantId: testVariantId },
        data: { stockQty: initialStock, reservedQty: 0 },
      });
    }
    if (testCustomerId) {
      await prisma.user.delete({ where: { id: testCustomerId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  it("hashes and verifies passwords securely with bcrypt", async () => {
    const hash = await hashPassword("KidsBoutique@2026");
    expect(hash).not.toBe("KidsBoutique@2026");
    expect(await verifyPassword("KidsBoutique@2026", hash)).toBe(true);
    expect(await verifyPassword("WrongPass", hash)).toBe(false);
  });

  it("enforces sliding-window API rate limiting", () => {
    clearRateLimitsForTest();
    for (let i = 0; i < 3; i++) {
      expect(checkRateLimit("test:ip", 3, 60_000).allowed).toBe(true);
    }
    const blocked = checkRateLimit("test:ip", 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("validates uploaded image magic bytes and rejects spoofed files", () => {
    const fakeBuffer = Buffer.from("not-a-real-image-script");
    expect(validateUploadedImageBuffer(fakeBuffer, "image/jpeg").valid).toBe(false);

    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(validateUploadedImageBuffer(pngHeader, "image/png")).toEqual({
      valid: true,
      ext: "png",
    });
  });

  it("computes pricing server-side and rejects invalid or below-minimum coupons", async () => {
    const pricingNoCoupon = await calculateOrderPricing({
      rawItems: [{ variantId: testVariantId, quantity: 1 }],
      paymentMethod: "COD",
      shippingMethod: "STANDARD",
    });

    expect(pricingNoCoupon.items.length).toBe(1);
    expect(pricingNoCoupon.subtotal).toBe(799); // Sale price on LL-BOY-002
    expect(pricingNoCoupon.shippingCharge).toBe(99);
    expect(pricingNoCoupon.codFee).toBe(49);
    expect(pricingNoCoupon.totalAmount).toBe(799 + 99 + 49);

    // Below minimum ₹1,499 for WELCOME10
    const lowCoupon = await calculateOrderPricing({
      rawItems: [{ variantId: testVariantId, quantity: 1 }],
      couponCode: "WELCOME10",
    });
    expect(lowCoupon.couponDiscount).toBe(0);
    expect(lowCoupon.couponError).toContain("Minimum order value");

    // 2 units = ₹1,598 -> qualifies for 10% WELCOME10 (₹160 discount)
    const validCoupon = await calculateOrderPricing({
      rawItems: [{ variantId: testVariantId, quantity: 2 }],
      couponCode: "WELCOME10",
    });
    expect(validCoupon.couponError).toBeNull();
    expect(validCoupon.couponDiscount).toBe(160);
  });

  it("prevents overselling via transactional stock reservation and releases on failure", async () => {
    // 1. Reserve 2 units
    await prisma.$transaction(async (tx) => {
      await reserveStockTx(
        tx,
        [{ variantId: testVariantId, quantity: 2 }],
        "TEST-ORD-1"
      );
    });

    const afterReserve = await prisma.inventory.findUnique({
      where: { variantId: testVariantId },
    });
    expect(afterReserve?.reservedQty).toBe(2);

    // 2. Attempt to reserve more than remaining available -> must throw StockConflictError
    await expect(
      prisma.$transaction(async (tx) => {
        await reserveStockTx(
          tx,
          [{ variantId: testVariantId, quantity: initialStock }],
          "TEST-ORD-OVERSELL"
        );
      })
    ).rejects.toBeInstanceOf(StockConflictError);

    // 3. Release reservation (payment failed path)
    await prisma.$transaction(async (tx) => {
      await releaseReservedStockTx(
        tx,
        [{ variantId: testVariantId, quantity: 2 }],
        "TEST-ORD-1"
      );
    });

    const afterRelease = await prisma.inventory.findUnique({
      where: { variantId: testVariantId },
    });
    expect(afterRelease?.reservedQty).toBe(0);
    expect(afterRelease?.stockQty).toBe(initialStock);

    // 4. Reserve & Commit deduction
    await prisma.$transaction(async (tx) => {
      await reserveStockTx(
        tx,
        [{ variantId: testVariantId, quantity: 1 }],
        "TEST-ORD-2"
      );
      await commitReservedStockTx(
        tx,
        [{ variantId: testVariantId, quantity: 1 }],
        "TEST-ORD-2"
      );
    });

    const afterCommit = await prisma.inventory.findUnique({
      where: { variantId: testVariantId },
    });
    expect(afterCommit?.stockQty).toBe(initialStock - 1);
    expect(afterCommit?.reservedQty).toBe(0);
  });

  it("verifies Razorpay payment and webhook HMAC-SHA256 signatures accurately", () => {
    process.env.RAZORPAY_KEY_SECRET = "test_rzp_secret_123";
    process.env.RAZORPAY_WEBHOOK_SECRET = "test_webhook_secret_456";

    const rzpOrderId = "order_Test123";
    const rzpPayId = "pay_Test456";
    const validSig = crypto
      .createHmac("sha256", "test_rzp_secret_123")
      .update(`${rzpOrderId}|${rzpPayId}`)
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPayId,
        razorpaySignature: validSig,
      })
    ).toBe(true);

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPayId,
        razorpaySignature: "tampered_signature_0000000000000000000000000000000",
      })
    ).toBe(false);

    const webhookBody = JSON.stringify({ event: "payment.captured" });
    const whSig = crypto
      .createHmac("sha256", "test_webhook_secret_456")
      .update(webhookBody)
      .digest("hex");

    expect(verifyRazorpayWebhookSignature(webhookBody, whSig)).toBe(true);
    expect(verifyRazorpayWebhookSignature(webhookBody, "bad")).toBe(false);
  });
});
