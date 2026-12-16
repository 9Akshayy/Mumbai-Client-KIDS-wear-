import { cookies, headers } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";
import { getJwtSecret } from "@/lib/env";
import { generateRandomToken } from "@/lib/security";

export const AUTH_COOKIE_NAME = "ll_session";
export const GUEST_COOKIE_NAME = "ll_guest";

export interface SessionPayload {
  userId: string;
  email: string;
  userType: "CUSTOMER" | "ADMIN";
  roleSlug?: string | null;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  userType: "CUSTOMER" | "ADMIN";
  isActive: boolean;
  emailVerified: Date | null;
  roleSlug: string | null;
  roleName: string | null;
  permissions: string[];
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.userId || !payload.email || !payload.userType) {
      return null;
    }
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      userType: payload.userType as "CUSTOMER" | "ADMIN",
      roleSlug: payload.roleSlug ? String(payload.roleSlug) : null,
    };
  } catch {
    return null;
  }
}

async function shouldUseSecureCookie(): Promise<boolean> {
  if (process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://")) {
    return true;
  }
  try {
    const hdrs = await headers();
    if (hdrs.get("x-forwarded-proto") === "https") {
      return true;
    }
  } catch {
    // Ignore when called outside an HTTP request context
  }
  return false;
}

export async function setSessionCookie(payload: SessionPayload) {
  const token = await signSessionToken(payload);
  const cookieStore = await cookies();
  const secure = await shouldUseSecureCookie();
  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE_NAME);
}

export async function getOrCreateGuestSessionId(): Promise<string> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(GUEST_COOKIE_NAME)?.value;
  if (existing && existing.length >= 16) {
    return existing;
  }
  const guestId = generateRandomToken(16);
  const secure = await shouldUseSecureCookie();
  cookieStore.set(GUEST_COOKIE_NAME, guestId, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return guestId;
}

export async function getGuestSessionId(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(GUEST_COOKIE_NAME)?.value ?? null;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  let token: string | undefined;
  try {
    const cookieStore = await cookies();
    token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  } catch {
    return null;
  }
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      role: {
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      },
    },
  });

  if (!user || !user.isActive) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    userType: user.userType,
    isActive: user.isActive,
    emailVerified: user.emailVerified,
    roleSlug: user.role?.slug ?? null,
    roleName: user.role?.name ?? null,
    permissions: user.role?.permissions.map((rp) => rp.permission.key) ?? [],
  };
}

export function hasPermission(user: AuthUser | null, permissionKey: string): boolean {
  if (!user || user.userType !== "ADMIN") return false;
  if (user.roleSlug === "super-admin") return true;
  return user.permissions.includes(permissionKey);
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("Authentication required", 401);
  }
  return user;
}

export async function requireAdmin(permissionKey?: string): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("Authentication required", 401);
  }
  if (user.userType !== "ADMIN") {
    throw new AuthError("Admin access required", 403);
  }
  if (permissionKey && !hasPermission(user, permissionKey)) {
    throw new AuthError(`Missing required permission: ${permissionKey}`, 403);
  }
  return user;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}
