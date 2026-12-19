import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Sesi tidak aktif" }, { status: 401 });
    }
    if (session.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Akses ditolak. Fitur ini hanya untuk Admin." },
        { status: 403 }
      );
    }

    const data = await prisma.kategori.findMany({
      include: {
        _count: {
          select: { barang: true },
        },
      },
      orderBy: { nama_kategori: "asc" },
    });

    return NextResponse.json({ data });
  } catch (error) {
    console.error("Kategori GET error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data kategori" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Sesi tidak aktif" }, { status: 401 });
    }
    if (session.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Akses ditolak. Fitur ini hanya untuk Admin." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    const nama_kategori =
      typeof body?.nama_kategori === "string" ? body.nama_kategori.trim() : "";
    const deskripsi =
      typeof body?.deskripsi === "string" ? body.deskripsi.trim() : "";

    if (!nama_kategori) {
      return NextResponse.json(
        { error: "Nama kategori wajib diisi" },
        { status: 400 }
      );
    }

    const existing = await prisma.kategori.findUnique({
      where: { nama_kategori },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Nama kategori sudah ada" },
        { status: 409 }
      );
    }

    const created = await prisma.kategori.create({
      data: { nama_kategori, deskripsi },
      include: { _count: { select: { barang: true } } },
    });

    return NextResponse.json(
      { message: "Kategori berhasil ditambahkan", data: created },
      { status: 201 }
    );
  } catch (error) {
    console.error("Kategori POST error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan kategori" },
      { status: 500 }
    );
  }
}
