import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export type UserRole = "ADMIN" | "PEMILIK";

export interface SessionUser {
  userId: number;
  username: string;
  role: UserRole;
  namaLengkap: string;
}

export const SESSION_COOKIE_NAME = "gisya_session";

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.SESSION_SECRET || "toko-gisya-inventaris-lokal-rahasia-2026";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    userId: user.userId,
    username: user.username,
    role: user.role,
    namaLengkap: user.namaLengkap,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.userId !== "number" ||
      typeof payload.username !== "string" ||
      (payload.role !== "ADMIN" && payload.role !== "PEMILIK") ||
      typeof payload.namaLengkap !== "string"
    ) {
      return null;
    }

    return {
      userId: payload.userId,
      username: payload.username,
      role: payload.role,
      namaLengkap: payload.namaLengkap,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function getHomePathByRole(role: UserRole): string {
  return role === "ADMIN" ? "/dashboard" : "/laporan";
}
