import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  getHomePathByRole,
  signSessionToken,
  type UserRole,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const username =
      typeof body?.username === "string" ? body.username.trim() : "";
    const password =
      typeof body?.password === "string" ? body.password : "";

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username dan password wajib diisi" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { username },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Username atau password salah" },
        { status: 401 }
      );
    }

    const passwordValid = await bcrypt.compare(password, user.password);
    if (!passwordValid) {
      return NextResponse.json(
        { error: "Username atau password salah" },
        { status: 401 }
      );
    }

    const role = user.role as UserRole;
    if (role !== "ADMIN" && role !== "PEMILIK") {
      return NextResponse.json(
        { error: "Peran pengguna tidak valid" },
        { status: 403 }
      );
    }

    const token = await signSessionToken({
      userId: user.id,
      username: user.username,
      role,
      namaLengkap: user.nama_lengkap,
    });

    const redirectTo = getHomePathByRole(role);
    const response = NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        role,
        nama_lengkap: user.nama_lengkap,
      },
      redirectTo,
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/",
      maxAge: 60 * 60 * 24, // 24 jam
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server saat login" },
      { status: 500 }
    );
  }
}
