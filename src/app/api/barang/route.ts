import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  cekStatusStok,
  hitungMargin,
  hitungPersentaseMargin,
} from "@/lib/inventory";

export async function GET(request: Request) {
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

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim().toLowerCase() || "";
    const kategoriIdParam = searchParams.get("kategoriId");
    const kategoriId =
      kategoriIdParam && kategoriIdParam !== "all"
        ? Number(kategoriIdParam)
        : undefined;

    const barangList = await prisma.barang.findMany({
      where: {
        ...(kategoriId && !Number.isNaN(kategoriId)
          ? { kategori_id: kategoriId }
          : {}),
      },
      include: { kategori: true },
      orderBy: { kode_barang: "asc" },
    });

    const filtered = q
      ? barangList.filter(
          (item) =>
            item.nama_barang.toLowerCase().includes(q) ||
            item.kode_barang.toLowerCase().includes(q) ||
            item.supplier.toLowerCase().includes(q)
        )
      : barangList;

    const data = filtered.map((item) => ({
      ...item,
      margin: hitungMargin(item.harga_beli, item.harga_jual),
      persentase_margin: hitungPersentaseMargin(
        item.harga_beli,
        item.harga_jual
      ),
      status: cekStatusStok(item.stok, item.stok_minimum),
    }));

    return NextResponse.json({ data });
  } catch (error) {
    console.error("Barang GET error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data barang" },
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
    if (!body) {
      return NextResponse.json(
        { error: "Lengkapi seluruh kolom wajib dan pastikan format angka valid" },
        { status: 400 }
      );
    }

    const kode_barang =
      typeof body.kode_barang === "string" ? body.kode_barang.trim() : "";
    const nama_barang =
      typeof body.nama_barang === "string" ? body.nama_barang.trim() : "";
    const satuan = typeof body.satuan === "string" ? body.satuan.trim() : "";
    const supplier =
      typeof body.supplier === "string" ? body.supplier.trim() : "";
    const deskripsi =
      typeof body.deskripsi === "string" ? body.deskripsi.trim() : "";

    const kategori_id = Number(body.kategori_id);
    const harga_beli = Number(body.harga_beli);
    const harga_jual = Number(body.harga_jual);
    const stok = Number(body.stok);
    const stok_minimum = Number(body.stok_minimum);

    if (
      !kode_barang ||
      !nama_barang ||
      !satuan ||
      !Number.isInteger(kategori_id) ||
      kategori_id <= 0 ||
      Number.isNaN(harga_beli) ||
      Number.isNaN(harga_jual) ||
      !Number.isInteger(stok) ||
      !Number.isInteger(stok_minimum) ||
      harga_beli < 0 ||
      harga_jual < 0 ||
      stok < 0 ||
      stok_minimum < 0
    ) {
      return NextResponse.json(
        { error: "Lengkapi seluruh kolom wajib dan pastikan format angka valid" },
        { status: 400 }
      );
    }

    const existing = await prisma.barang.findUnique({
      where: { kode_barang },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Kode barang sudah digunakan, silakan masukkan kode lain" },
        { status: 409 }
      );
    }

    const kategoriExists = await prisma.kategori.findUnique({
      where: { id: kategori_id },
    });
    if (!kategoriExists) {
      return NextResponse.json(
        { error: "Lengkapi seluruh kolom wajib dan pastikan format angka valid" },
        { status: 400 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const barang = await tx.barang.create({
        data: {
          kode_barang,
          nama_barang,
          kategori_id,
          satuan,
          harga_beli,
          harga_jual,
          stok,
          stok_minimum,
          supplier,
          deskripsi,
        },
        include: { kategori: true },
      });

      if (stok > 0) {
        await tx.riwayatStok.create({
          data: {
            barang_id: barang.id,
            user_id: session.userId,
            jenis: "MASUK",
            jumlah: stok,
            stok_sebelum: 0,
            stok_sesudah: stok,
            keterangan: "Stok awal barang baru",
          },
        });
      }

      return barang;
    });

    return NextResponse.json(
      {
        message: "Data barang berhasil disimpan",
        data: {
          ...created,
          margin: hitungMargin(created.harga_beli, created.harga_jual),
          persentase_margin: hitungPersentaseMargin(
            created.harga_beli,
            created.harga_jual
          ),
          status: cekStatusStok(created.stok, created.stok_minimum),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Barang POST error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan data barang" },
      { status: 500 }
    );
  }
}
