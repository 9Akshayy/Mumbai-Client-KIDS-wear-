import bcrypt from "bcryptjs";
import crypto from "crypto";

const BCRYPT_ROUNDS = 12;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateRandomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// In-memory sliding window rate limiter for API protection.
// In multi-instance production deployments, back this with Redis.
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();
  const windowStart = now - windowMs;
  const timestamps = (rateBuckets.get(key) || []).filter((t) => t > windowStart);
  if (timestamps.length >= limit) {
    const oldest = timestamps[0] || now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBuckets.set(key, timestamps);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return { allowed: true, remaining: limit - timestamps.length, retryAfterSeconds: 0 };
}

export function clearRateLimitsForTest() {
  rateBuckets.clear();
}

export function sanitizePlainText(input: string): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim();
}

export function verifyCsrfOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }
  const origin = request.headers.get("origin");
  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!origin || !host) {
    // Allow non-browser server-to-server/test requests without Origin header when explicit
    return true;
  }
  try {
    const originHost = new URL(origin).host;
    const allowedHosts = host.split(",").map((h) => h.trim());
    return allowedHosts.includes(originHost);
  } catch {
    return false;
  }
}

export function validateUploadedImageBuffer(
  buffer: Buffer,
  mimeType: string
): { valid: boolean; ext: string; error?: string } {
  const MAX_BYTES = 5 * 1024 * 1024; // 5MB
  if (buffer.length === 0 || buffer.length > MAX_BYTES) {
    return { valid: false, ext: "", error: "Image must be between 1 byte and 5MB." };
  }

  // Check magic bytes to prevent spoofed file extensions
  const isJpeg =
    buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";

  const normalizedMime = (mimeType || "").toLowerCase();
  const permissiveMime =
    normalizedMime === "" || normalizedMime === "application/octet-stream";

  if (
    isJpeg &&
    (permissiveMime ||
      normalizedMime === "image/jpeg" ||
      normalizedMime === "image/jpg" ||
      normalizedMime === "image/pjpeg")
  ) {
    return { valid: true, ext: "jpg" };
  }
  if (isPng && (permissiveMime || normalizedMime === "image/png")) {
    return { valid: true, ext: "png" };
  }
  if (isWebp && (permissiveMime || normalizedMime === "image/webp")) {
    return { valid: true, ext: "webp" };
  }

  return {
    valid: false,
    ext: "",
    error: "Only valid JPEG, PNG, or WebP images are allowed.",
  };
}
