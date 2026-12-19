import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

    const { id: idParam } = await context.params;
    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "ID kategori tidak valid" },
        { status: 400 }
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

    const duplicate = await prisma.kategori.findFirst({
      where: {
        nama_kategori,
        NOT: { id },
      },
    });
    if (duplicate) {
      return NextResponse.json(
        { error: "Nama kategori sudah ada" },
        { status: 409 }
      );
    }

    const updated = await prisma.kategori.update({
      where: { id },
      data: { nama_kategori, deskripsi },
      include: { _count: { select: { barang: true } } },
    });

    return NextResponse.json({
      message: "Kategori berhasil diperbarui",
      data: updated,
    });
  } catch (error) {
    console.error("Kategori PUT error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memperbarui kategori" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

    const { id: idParam } = await context.params;
    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "ID kategori tidak valid" },
        { status: 400 }
      );
    }

    const kategori = await prisma.kategori.findUnique({
      where: { id },
      include: { _count: { select: { barang: true } } },
    });

    if (!kategori) {
      return NextResponse.json(
        { error: "Kategori tidak ditemukan" },
        { status: 404 }
      );
    }

    if (kategori._count.barang > 0) {
      return NextResponse.json(
        {
          error:
            "Kategori tidak dapat dihapus karena masih digunakan oleh data barang",
        },
        { status: 400 }
      );
    }

    await prisma.kategori.delete({ where: { id } });

    return NextResponse.json({
      message: "Kategori berhasil dihapus",
    });
  } catch (error) {
    console.error("Kategori DELETE error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menghapus kategori" },
      { status: 500 }
    );
  }
}
