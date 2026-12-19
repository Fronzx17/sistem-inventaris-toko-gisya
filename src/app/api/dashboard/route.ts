import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { cekStatusStok, hitungMargin } from "@/lib/inventory";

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

    const barangList = await prisma.barang.findMany({
      include: { kategori: true },
      orderBy: { updated_at: "desc" },
    });

    const totalJenisBarang = barangList.length;
    const totalStok = barangList.reduce((acc, item) => acc + item.stok, 0);
    const jumlahHabis = barangList.filter((item) => item.stok === 0).length;
    const jumlahMenipis = barangList.filter(
      (item) => item.stok > 0 && item.stok <= item.stok_minimum
    ).length;

    const items = barangList.map((item) => ({
      ...item,
      margin: hitungMargin(item.harga_beli, item.harga_jual),
      status: cekStatusStok(item.stok, item.stok_minimum),
    }));

    return NextResponse.json({
      ringkasan: {
        totalJenisBarang,
        totalStok,
        jumlahMenipis,
        jumlahHabis,
      },
      items,
    });
  } catch (error) {
    console.error("Dashboard GET error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data inventaris" },
      { status: 500 }
    );
  }
}
