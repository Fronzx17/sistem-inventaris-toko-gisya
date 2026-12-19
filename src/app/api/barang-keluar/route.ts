import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { cekStatusStok } from "@/lib/inventory";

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

    const riwayat = await prisma.riwayatStok.findMany({
      where: { jenis: "KELUAR" },
      include: {
        barang: {
          select: {
            id: true,
            kode_barang: true,
            nama_barang: true,
            satuan: true,
          },
        },
        user: {
          select: {
            id: true,
            username: true,
            nama_lengkap: true,
          },
        },
      },
      orderBy: { tanggal: "desc" },
      take: 50,
    });

    return NextResponse.json({ data: riwayat });
  } catch (error) {
    console.error("Barang keluar GET error:", error);
    return NextResponse.json(
      { error: "Gagal memuat riwayat barang keluar" },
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
    const barangId = Number(body?.barang_id);
    const jumlah = Number(body?.jumlah);
    const keterangan =
      typeof body?.keterangan === "string" ? body.keterangan.trim() : "";

    if (!Number.isInteger(barangId) || barangId <= 0) {
      return NextResponse.json(
        { error: "Pilih barang terlebih dahulu" },
        { status: 400 }
      );
    }

    if (!Number.isInteger(jumlah) || jumlah <= 0) {
      return NextResponse.json(
        { error: "Jumlah barang keluar harus lebih dari 0" },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const barang = await tx.barang.findUnique({ where: { id: barangId } });
      if (!barang) {
        return { error: "Data barang tidak ditemukan", status: 404 as const };
      }

      if (jumlah > barang.stok) {
        return {
          error: "Jumlah barang keluar melebihi stok yang tersedia",
          status: 400 as const,
        };
      }

      const stokSebelum = barang.stok;
      const stokSesudah = stokSebelum - jumlah;

      const updatedBarang = await tx.barang.update({
        where: { id: barangId },
        data: { stok: stokSesudah },
      });

      const riwayat = await tx.riwayatStok.create({
        data: {
          barang_id: barangId,
          user_id: session.userId,
          jenis: "KELUAR",
          jumlah,
          stok_sebelum: stokSebelum,
          stok_sesudah: stokSesudah,
          keterangan: keterangan || "Barang keluar / terjual",
        },
        include: {
          barang: {
            select: {
              id: true,
              kode_barang: true,
              nama_barang: true,
              satuan: true,
            },
          },
          user: {
            select: {
              id: true,
              username: true,
              nama_lengkap: true,
            },
          },
        },
      });

      return { updatedBarang, riwayat };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    const { updatedBarang, riwayat } = result;
    const statusStok = cekStatusStok(
      updatedBarang.stok,
      updatedBarang.stok_minimum
    );
    const perluRestock = updatedBarang.stok <= updatedBarang.stok_minimum;

    return NextResponse.json(
      {
        message: "Transaksi barang keluar berhasil disimpan",
        notifikasi: perluRestock
          ? `Peringatan: Stok ${updatedBarang.nama_barang} menipis / segera lakukan restock!`
          : null,
        status_stok: statusStok,
        barang: updatedBarang,
        riwayat,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Barang keluar POST error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan transaksi barang keluar" },
      { status: 500 }
    );
  }
}
