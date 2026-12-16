import Razorpay from "razorpay";
import crypto from "crypto";
import { getRazorpayConfig } from "@/lib/env";
import { constantTimeEqual } from "@/lib/security";

export function getRazorpayClient(): Razorpay | null {
  const { keyId, keySecret, isConfigured } = getRazorpayConfig();
  if (!isConfigured) return null;
  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

export async function createRazorpayOrder(params: {
  amountInRupees: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{
  mode: "LIVE" | "UNCONFIGURED";
  razorpayOrderId: string | null;
  keyId: string | null;
  amountPaise: number;
  currency: string;
}> {
  const config = getRazorpayConfig();
  const amountPaise = Math.round(params.amountInRupees * 100);
  const client = getRazorpayClient();

  if (!client) {
    return {
      mode: "UNCONFIGURED",
      razorpayOrderId: null,
      keyId: null,
      amountPaise,
      currency: "INR",
    };
  }

  const order = await client.orders.create({
    amount: amountPaise,
    currency: "INR",
    receipt: params.receipt,
    notes: params.notes || {},
  });

  return {
    mode: "LIVE",
    razorpayOrderId: order.id,
    keyId: config.keyId,
    amountPaise,
    currency: "INR",
  };
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const { keySecret } = getRazorpayConfig();
  if (!keySecret) return false;
  const body = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expectedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(body)
    .digest("hex");
  return constantTimeEqual(expectedSignature, params.razorpaySignature);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const { webhookSecret } = getRazorpayConfig();
  if (!webhookSecret || !signatureHeader) return false;
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");
  return constantTimeEqual(expected, signatureHeader);
}

export async function issueRazorpayRefund(params: {
  razorpayPaymentId: string;
  amountInRupees: number;
  notes?: Record<string, string>;
}): Promise<{
  processed: boolean;
  gatewayRefundId: string | null;
  reason?: string;
}> {
  const client = getRazorpayClient();
  if (!client) {
    return {
      processed: false,
      gatewayRefundId: null,
      reason: "Razorpay credentials not configured; record manual refund after gateway settlement.",
    };
  }

  const refund = await client.payments.refund(params.razorpayPaymentId, {
    amount: Math.round(params.amountInRupees * 100),
    notes: params.notes,
  });

  return {
    processed: true,
    gatewayRefundId: refund.id,
  };
}
