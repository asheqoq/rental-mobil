import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const ADMIN_COOKIE_NAME = "rentc_admin_session";

function getSecretKey() {
  const secret =
    process.env.AUTH_SECRET || "rentc-dev-secret-key-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

async function isValidAdminCookie(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return Boolean(payload.id && payload.email);
  } catch {
    return false;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Izinkan halaman login & endpoint login tanpa sesi
  const isLoginPage = pathname === "/admin/login";
  const isLoginApi = pathname === "/api/admin/auth/login";

  if (isLoginApi) {
    return NextResponse.next();
  }

  const loggedIn = await isValidAdminCookie(req);

  // Jika sudah login lalu membuka /admin/login, arahkan ke dashboard admin
  if (isLoginPage) {
    if (loggedIn) {
      return NextResponse.redirect(new URL("/admin", req.url));
    }
    return NextResponse.next();
  }

  // Proteksi semua halaman /admin/*
  if (pathname.startsWith("/admin")) {
    if (!loggedIn) {
      return NextResponse.redirect(new URL("/admin/login", req.url));
    }
  }

  // Proteksi semua API /api/admin/*
  if (pathname.startsWith("/api/admin")) {
    if (!loggedIn) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
