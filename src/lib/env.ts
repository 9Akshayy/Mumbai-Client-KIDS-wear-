export function getAppUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    "http://localhost:3000"
  );
}

export function getJwtSecret(): Uint8Array {
  const secret =
    process.env.AUTH_JWT_SECRET ||
    (process.env.NODE_ENV !== "production"
      ? "dev-only-avixo-jwt-secret-change-in-prod"
      : "");
  if (!secret) {
    throw new Error("AUTH_JWT_SECRET environment variable is required in production.");
  }
  return new TextEncoder().encode(secret);
}

export function getRazorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "";
  return {
    keyId,
    keySecret,
    webhookSecret,
    isConfigured: Boolean(keyId && keySecret),
  };
}

export function getShiprocketConfig() {
  const email = process.env.SHIPROCKET_EMAIL || "";
  const password = process.env.SHIPROCKET_PASSWORD || "";
  const baseUrl =
    process.env.SHIPROCKET_BASE_URL || "https://apiv2.shiprocket.in/v1/external";
  const pickupLocation = process.env.SHIPROCKET_PICKUP_LOCATION || "Primary";
  return {
    email,
    password,
    baseUrl,
    pickupLocation,
    isConfigured: Boolean(email && password),
  };
}

export function getSmtpConfig() {
  const host = process.env.SMTP_HOST || "";
  const port = Number(process.env.SMTP_PORT || "587");
  const user = process.env.SMTP_USER || "";
  const pass = process.env.SMTP_PASS || "";
  const from = process.env.SMTP_FROM || "AVIXO <care@avixo.in>";
  return {
    host,
    port,
    user,
    pass,
    from,
    isConfigured: Boolean(host && user && pass),
  };
}
