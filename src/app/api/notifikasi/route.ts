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

    const allBarang = await prisma.barang.findMany({
      include: { kategori: true },
      orderBy: [{ stok: "asc" }, { nama_barang: "asc" }],
    });

    const menipisAtauHabis = allBarang
      .filter((item) => item.stok <= item.stok_minimum)
      .map((item) => ({
        ...item,
        status: cekStatusStok(item.stok, item.stok_minimum),
        pesan: `Peringatan: Stok ${item.nama_barang} menipis / segera lakukan restock!`,
      }));

    return NextResponse.json({
      count: menipisAtauHabis.length,
      data: menipisAtauHabis,
    });
  } catch (error) {
    console.error("Notifikasi GET error:", error);
    return NextResponse.json(
      { error: "Gagal memuat notifikasi stok" },
      { status: 500 }
    );
  }
}
