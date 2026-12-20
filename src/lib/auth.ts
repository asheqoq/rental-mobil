import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "rentc_admin_session";

export interface AdminSession {
  id: number;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "OPERATOR";
}

function getSecretKey() {
  const secret = process.env.AUTH_SECRET || "rentc-dev-secret-key-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

export async function createAdminToken(payload: AdminSession): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getSecretKey());
}

export async function verifyAdminToken(token: string): Promise<AdminSession | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.id || !payload.email) return null;
    return {
      id: Number(payload.id),
      name: String(payload.name),
      email: String(payload.email),
      role: (payload.role as AdminSession["role"]) || "OPERATOR",
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}
