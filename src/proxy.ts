import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  getHomePathByRole,
  verifySessionToken,
} from "@/lib/auth";

const PUBLIC_PATHS = ["/login", "/api/auth/login", "/api/auth/logout"];

const ADMIN_ONLY_PREFIXES = [
  "/dashboard",
  "/barang",
  "/barang-keluar",
  "/kategori",
  "/transaksi-keluar",
  "/ubah-harga",
  "/notifikasi",
  "/api/barang",
  "/api/barang-keluar",
  "/api/kategori",
  "/api/notifikasi",
  "/api/transaksi-keluar",
  "/api/dashboard",
];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    pathname.startsWith("/images/")
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isPublic = matchesPrefix(pathname, PUBLIC_PATHS);

  // Belum login
  if (!session) {
    if (isPublic) {
      return NextResponse.next();
    }

    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Sesi tidak valid atau telah berakhir. Silakan login kembali." },
        { status: 401 }
      );
    }

    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Sudah login dan membuka /login atau /
  if (pathname === "/login" || pathname === "/") {
    const homeUrl = new URL(getHomePathByRole(session.role), request.url);
    return NextResponse.redirect(homeUrl);
  }

  // Pembatasan hak akses berdasarkan peran (PEMILIK hanya boleh akses Laporan & Logout)
  if (
    session.role === "PEMILIK" &&
    matchesPrefix(pathname, ADMIN_ONLY_PREFIXES)
  ) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Akses ditolak. Fitur ini hanya untuk Admin." },
        { status: 403 }
      );
    }

    const laporanUrl = new URL("/laporan", request.url);
    return NextResponse.redirect(laporanUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
