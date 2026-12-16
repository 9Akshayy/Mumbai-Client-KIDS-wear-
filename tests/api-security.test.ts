import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { signSessionToken, verifySessionToken, hasPermission } from "@/lib/auth";
import { POST as loginHandler } from "@/app/api/auth/login/route";
import { GET as adminSettingsGet } from "@/app/api/admin/settings/route";
import { POST as adminCouponPost } from "@/app/api/admin/coupons/route";
import { POST as webhookHandler } from "@/app/api/webhooks/razorpay/route";

describe("Authorization, RBAC & Webhook Idempotency Tests", () => {
  let customerId = "";
  let productMgrId = "";

  beforeAll(async () => {
    const pmRole = await prisma.adminRole.findUnique({
      where: { slug: "product-manager" },
    });
    const cust = await prisma.user.create({
      data: {
        name: "Cust Auth Test",
        email: `cust-auth-${Date.now()}@example.com`,
        passwordHash: "hash",
        userType: "CUSTOMER",
      },
    });
    customerId = cust.id;

    if (pmRole) {
      const pm = await prisma.user.create({
        data: {
          name: "PM Auth Test",
          email: `pm-auth-${Date.now()}@example.com`,
          passwordHash: "hash",
          userType: "ADMIN",
          roleId: pmRole.id,
        },
      });
      productMgrId = pm.id;
    }
  });

  afterAll(async () => {
    if (customerId) {
      await prisma.user.delete({ where: { id: customerId } }).catch(() => {});
    }
    if (productMgrId) {
      await prisma.user.delete({ where: { id: productMgrId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  it("signs and verifies JWT session tokens", async () => {
    const token = await signSessionToken({
      userId: "u1",
      email: "parent@example.com",
      userType: "CUSTOMER",
      roleSlug: null,
    });
    const verified = await verifySessionToken(token);
    expect(verified?.userId).toBe("u1");
    expect(verified?.userType).toBe("CUSTOMER");

    expect(await verifySessionToken("invalid.jwt.token")).toBeNull();
  });

  it("enforces role-based permissions accurately", () => {
    const customer = {
      id: "c1",
      email: "c@example.com",
      name: "C",
      phone: null,
      userType: "CUSTOMER" as const,
      isActive: true,
      emailVerified: null,
      roleSlug: null,
      roleName: null,
      permissions: [],
    };
    expect(hasPermission(customer, "products.write")).toBe(false);

    const productManager = {
      ...customer,
      userType: "ADMIN" as const,
      roleSlug: "product-manager",
      permissions: ["products.read", "products.write"],
    };
    expect(hasPermission(productManager, "products.write")).toBe(true);
    expect(hasPermission(productManager, "settings.write")).toBe(false);
  });

  it("blocks unauthenticated requests to admin endpoints with 401", async () => {
    const res1 = await adminSettingsGet();
    expect(res1.status).toBe(401);

    const req = new Request("http://localhost:3000/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "HACK" }),
    });
    const res2 = await adminCouponPost(req);
    expect(res2.status).toBe(401);
  });

  it("rejects invalid login attempts with 401", async () => {
    const req = new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "nonexistent-user@example.com",
        password: "BadPassword1",
      }),
    });
    const res = await loginHandler(req);
    expect(res.status).toBe(401);
  });

  it("rejects tampered Razorpay webhook requests with 401", async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = "wh_secret_verify";
    const req = new Request("http://localhost:3000/api/webhooks/razorpay", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": "forged_sig",
      },
      body: JSON.stringify({ event: "payment.captured" }),
    });
    const res = await webhookHandler(req);
    expect(res.status).toBe(401);
  });

  it("handles duplicate Razorpay webhook events idempotently without double-deducting stock", async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = "wh_secret_idempotent";
    const crypto = await import("crypto");

    const variant = await prisma.productVariant.findFirst({
      where: { sku: "LL-BOY-002-BLU-5Y" },
      include: { inventory: true },
    });
    if (!variant || !variant.inventory) throw new Error("Variant missing");
    const origStock = variant.inventory.stockQty;

    // Create a PAYMENT_PENDING order with 1 reserved unit
    const rzpOrderId = `order_wh_${Date.now()}`;
    const order = await prisma.order.create({
      data: {
        orderNumber: `LL-WH-${Date.now().toString().slice(-4)}`,
        customerName: "Webhook Parent",
        guestEmail: "wh@example.com",
        status: "PAYMENT_PENDING",
        paymentMethod: "RAZORPAY",
        paymentStatus: "PENDING",
        subtotal: 799,
        totalAmount: 799,
        shippingAddress: { city: "Mumbai", pincode: "400050" },
        billingAddress: { city: "Mumbai", pincode: "400050" },
        stockPolicyApplied: "RESERVED",
        items: {
          create: {
            productId: variant.productId,
            variantId: variant.id,
            productName: "Tee",
            productSlug: "tee",
            sku: variant.sku,
            sizeName: "5 Years",
            colourName: "Blue",
            regularPrice: 999,
            unitPrice: 799,
            taxRate: 12,
            quantity: 1,
            totalPrice: 799,
          },
        },
        payments: {
          create: {
            provider: "RAZORPAY",
            method: "RAZORPAY",
            status: "PENDING",
            amount: 799,
            razorpayOrderId: rzpOrderId,
          },
        },
      },
    });
    await prisma.inventory.update({
      where: { variantId: variant.id },
      data: { reservedQty: { increment: 1 } },
    });

    const body = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: `pay_wh_${Date.now()}`,
            order_id: rzpOrderId,
            amount: 79900,
          },
        },
      },
    });
    const sig = crypto
      .createHmac("sha256", "wh_secret_idempotent")
      .update(body)
      .digest("hex");
    const evtId = `evt_dedupe_${Date.now()}`;

    const res1 = await webhookHandler(
      new Request("http://localhost:3000/api/webhooks/razorpay", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-razorpay-signature": sig,
          "x-razorpay-event-id": evtId,
        },
        body,
      })
    );
    expect(res1.status).toBe(200);
    expect((await res1.json()).duplicate).toBeUndefined();

    // Replay exact same webhook event
    const res2 = await webhookHandler(
      new Request("http://localhost:3000/api/webhooks/razorpay", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-razorpay-signature": sig,
          "x-razorpay-event-id": evtId,
        },
        body,
      })
    );
    expect(res2.status).toBe(200);
    expect((await res2.json()).duplicate).toBe(true);

    // Stock deducted exactly once
    const afterInv = await prisma.inventory.findUnique({
      where: { variantId: variant.id },
    });
    expect(afterInv?.stockQty).toBe(origStock - 1);
    expect(afterInv?.reservedQty).toBe(0);

    // Cleanup test order and restore stock
    await prisma.order.delete({ where: { id: order.id } });
    await prisma.inventory.update({
      where: { variantId: variant.id },
      data: { stockQty: origStock, reservedQty: 0 },
    });
  });
});
