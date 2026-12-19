import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { cekStatusStok, hitungMargin } from "@/lib/inventory";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Sesi tidak aktif" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const jenis = searchParams.get("jenis") || "semua";
    const startParam = searchParams.get("start");
    const endParam = searchParams.get("end");

    // Ambil seluruh barang untuk ringkasan kondisi stok (ditampilkan di bagian atas halaman)
    const allBarang = await prisma.barang.findMany({
      include: { kategori: true },
      orderBy: { kode_barang: "asc" },
    });

    const ringkasan = {
      totalJenisBarang: allBarang.length,
      totalStok: allBarang.reduce((acc, item) => acc + item.stok, 0),
      jumlahMenipis: allBarang.filter(
        (item) => item.stok > 0 && item.stok <= item.stok_minimum
      ).length,
      jumlahHabis: allBarang.filter((item) => item.stok === 0).length,
    };

    if (jenis === "summary") {
      return NextResponse.json({
        ringkasan,
        pencetak: {
          namaLengkap: session.namaLengkap,
          role: session.role,
        },
      });
    }

    if (jenis === "semua") {
      const data = allBarang.map((item) => ({
        id: item.id,
        kode_barang: item.kode_barang,
        nama_barang: item.nama_barang,
        kategori: item.kategori?.nama_kategori ?? "-",
        satuan: item.satuan,
        harga_beli: item.harga_beli,
        harga_jual: item.harga_jual,
        margin: hitungMargin(item.harga_beli, item.harga_jual),
        stok: item.stok,
        stok_minimum: item.stok_minimum,
        status: cekStatusStok(item.stok, item.stok_minimum),
        supplier: item.supplier || "-",
      }));

      return NextResponse.json({
        jenis,
        ringkasan,
        tanggalCetak: new Date().toISOString(),
        pencetak: {
          namaLengkap: session.namaLengkap,
          role: session.role,
        },
        data,
        message:
          data.length === 0
            ? "Tidak ditemukan data untuk kriteria laporan yang dipilih"
            : null,
      });
    }

    if (jenis === "menipis") {
      const data = allBarang
        .filter((item) => item.stok <= item.stok_minimum)
        .map((item) => ({
          id: item.id,
          kode_barang: item.kode_barang,
          nama_barang: item.nama_barang,
          kategori: item.kategori?.nama_kategori ?? "-",
          satuan: item.satuan,
          harga_beli: item.harga_beli,
          harga_jual: item.harga_jual,
          margin: hitungMargin(item.harga_beli, item.harga_jual),
          stok: item.stok,
          stok_minimum: item.stok_minimum,
          status: cekStatusStok(item.stok, item.stok_minimum),
          supplier: item.supplier || "-",
        }));

      return NextResponse.json({
        jenis,
        ringkasan,
        tanggalCetak: new Date().toISOString(),
        pencetak: {
          namaLengkap: session.namaLengkap,
          role: session.role,
        },
        data,
        message:
          data.length === 0
            ? "Tidak ditemukan data untuk kriteria laporan yang dipilih"
            : null,
      });
    }

    if (jenis === "keluar") {
      const dateFilter: { gte?: Date; lte?: Date } = {};
      if (startParam) {
        const startDate = new Date(`${startParam}T00:00:00.000`);
        if (!Number.isNaN(startDate.getTime())) {
          dateFilter.gte = startDate;
        }
      }
      if (endParam) {
        const endDate = new Date(`${endParam}T23:59:59.999`);
        if (!Number.isNaN(endDate.getTime())) {
          dateFilter.lte = endDate;
        }
      }

      const riwayat = await prisma.riwayatStok.findMany({
        where: {
          jenis: "KELUAR",
          ...(Object.keys(dateFilter).length > 0 ? { tanggal: dateFilter } : {}),
        },
        include: {
          barang: {
            select: {
              kode_barang: true,
              nama_barang: true,
              satuan: true,
            },
          },
          user: {
            select: {
              nama_lengkap: true,
            },
          },
        },
        orderBy: { tanggal: "desc" },
      });

      const data = riwayat.map((r) => ({
        id: r.id,
        tanggal: r.tanggal.toISOString(),
        kode_barang: r.barang.kode_barang,
        nama_barang: r.barang.nama_barang,
        satuan: r.barang.satuan,
        jumlah: r.jumlah,
        stok_sebelum: r.stok_sebelum,
        stok_sesudah: r.stok_sesudah,
        keterangan: r.keterangan || "-",
        petugas: r.user.nama_lengkap,
      }));

      return NextResponse.json({
        jenis,
        ringkasan,
        tanggalCetak: new Date().toISOString(),
        pencetak: {
          namaLengkap: session.namaLengkap,
          role: session.role,
        },
        data,
        message:
          data.length === 0
            ? "Tidak ditemukan data untuk kriteria laporan yang dipilih"
            : null,
      });
    }

    return NextResponse.json(
      { error: "Jenis laporan tidak valid" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Laporan GET error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data laporan" },
      { status: 500 }
    );
  }
}
