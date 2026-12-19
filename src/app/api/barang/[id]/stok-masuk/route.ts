import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  cekStatusStok,
  hitungMargin,
  hitungPersentaseMargin,
} from "@/lib/inventory";

export async function POST(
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
    const jumlah = Number(body?.jumlah);
    const keterangan =
      typeof body?.keterangan === "string" ? body.keterangan.trim() : "";

    if (!Number.isInteger(jumlah) || jumlah <= 0) {
      return NextResponse.json(
        { error: "Jumlah stok masuk harus berupa angka lebih dari 0" },
        { status: 400 }
      );
    }

    const barang = await prisma.barang.findUnique({ where: { id } });
    if (!barang) {
      return NextResponse.json(
        { error: "Data barang tidak ditemukan" },
        { status: 404 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const stokSebelum = barang.stok;
      const stokSesudah = stokSebelum + jumlah;

      const updatedBarang = await tx.barang.update({
        where: { id },
        data: { stok: stokSesudah },
        include: { kategori: true },
      });

      await tx.riwayatStok.create({
        data: {
          barang_id: id,
          user_id: session.userId,
          jenis: "MASUK",
          jumlah,
          stok_sebelum: stokSebelum,
          stok_sesudah: stokSesudah,
          keterangan: keterangan || "Stok masuk dari supplier",
        },
      });

      return updatedBarang;
    });

    return NextResponse.json({
      message: "Stok masuk berhasil ditambahkan",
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
    console.error("Stok masuk error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mencatat stok masuk" },
      { status: 500 }
    );
  }
}
