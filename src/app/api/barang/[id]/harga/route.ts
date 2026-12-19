import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  cekStatusStok,
  hitungMargin,
  hitungPersentaseMargin,
} from "@/lib/inventory";

export async function PATCH(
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
        { error: "ID barang tidak valid" },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => null);
    const rawBeli = body?.harga_beli;
    const rawJual = body?.harga_jual;

    const harga_beli =
      rawBeli === "" || rawBeli === null || rawBeli === undefined
        ? NaN
        : Number(rawBeli);
    const harga_jual =
      rawJual === "" || rawJual === null || rawJual === undefined
        ? NaN
        : Number(rawJual);

    if (
      !Number.isFinite(harga_beli) ||
      !Number.isFinite(harga_jual) ||
      harga_beli <= 0 ||
      harga_jual <= 0
    ) {
      return NextResponse.json(
        { error: "Masukkan nominal harga yang valid (lebih dari 0)" },
        { status: 400 }
      );
    }

    const existing = await prisma.barang.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Data barang tidak ditemukan" },
        { status: 404 }
      );
    }

    const updated = await prisma.barang.update({
      where: { id },
      data: { harga_beli, harga_jual },
      include: { kategori: true },
    });

    return NextResponse.json({
      message: "Harga barang berhasil diperbarui",
      data: {
        ...updated,
        margin: hitungMargin(updated.harga_beli, updated.harga_jual),
        persentase_margin: hitungPersentaseMargin(
          updated.harga_beli,
          updated.harga_jual
        ),
        status: cekStatusStok(updated.stok, updated.stok_minimum),
      },
    });
  } catch (error) {
    console.error("Ubah harga PATCH error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memperbarui harga barang" },
      { status: 500 }
    );
  }
}
