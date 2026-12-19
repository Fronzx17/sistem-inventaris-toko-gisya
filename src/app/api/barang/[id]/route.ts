import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  cekStatusStok,
  hitungMargin,
  hitungPersentaseMargin,
} from "@/lib/inventory";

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
        { error: "ID barang tidak valid" },
        { status: 400 }
      );
    }

    const existingBarang = await prisma.barang.findUnique({ where: { id } });
    if (!existingBarang) {
      return NextResponse.json(
        { error: "Data barang tidak ditemukan" },
        { status: 404 }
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

    const duplicate = await prisma.barang.findFirst({
      where: {
        kode_barang,
        NOT: { id },
      },
    });

    if (duplicate) {
      return NextResponse.json(
        { error: "Kode barang sudah digunakan, silakan masukkan kode lain" },
        { status: 409 }
      );
    }

    const updated = await prisma.barang.update({
      where: { id },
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

    return NextResponse.json({
      message: "Data barang berhasil disimpan",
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
    console.error("Barang PUT error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memperbarui data barang" },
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
        { error: "ID barang tidak valid" },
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

    await prisma.barang.delete({ where: { id } });

    return NextResponse.json({
      message: "Data barang berhasil dihapus",
    });
  } catch (error) {
    console.error("Barang DELETE error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menghapus data barang" },
      { status: 500 }
    );
  }
}
