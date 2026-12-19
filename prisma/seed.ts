import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const url = process.env.DATABASE_URL || "file:./dev.db";
const adapter = new PrismaBetterSqlite3({ url });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Memulai proses seed database Toko Gisya...");

  // 1. Seed Users (Admin & Pemilik)
  const adminPasswordHash = await bcrypt.hash("admin123", 10);
  const pemilikPasswordHash = await bcrypt.hash("pemilik123", 10);

  const admin = await prisma.user.upsert({
    where: { username: "admin" },
    update: {
      password: adminPasswordHash,
      role: "ADMIN",
      nama_lengkap: "Admin Toko Gisya",
    },
    create: {
      username: "admin",
      password: adminPasswordHash,
      role: "ADMIN",
      nama_lengkap: "Admin Toko Gisya",
    },
  });

  await prisma.user.upsert({
    where: { username: "pemilik" },
    update: {
      password: pemilikPasswordHash,
      role: "PEMILIK",
      nama_lengkap: "Gifar (Pemilik Toko)",
    },
    create: {
      username: "pemilik",
      password: pemilikPasswordHash,
      role: "PEMILIK",
      nama_lengkap: "Gifar (Pemilik Toko)",
    },
  });

  // 2. Seed 5 Kategori
  const kategoriNames = [
    { nama_kategori: "Sembako", deskripsi: "Kebutuhan pokok sehari-hari" },
    { nama_kategori: "Makanan", deskripsi: "Makanan instan, camilan, dan kue" },
    { nama_kategori: "Minuman", deskripsi: "Air mineral, teh, kopi, dan minuman kemasan" },
    { nama_kategori: "Kebutuhan Rumah Tangga", deskripsi: "Sabun, deterjen, dan perlengkapan kebersihan" },
    { nama_kategori: "Lainnya", deskripsi: "Barang kebutuhan harian lainnya" },
  ];

  const kategoriMap: Record<string, number> = {};
  for (const kat of kategoriNames) {
    const saved = await prisma.kategori.upsert({
      where: { nama_kategori: kat.nama_kategori },
      update: { deskripsi: kat.deskripsi },
      create: kat,
    });
    kategoriMap[kat.nama_kategori] = saved.id;
  }

  // 3. Seed 15 Barang contoh khas warung kelontong
  const barangList = [
    {
      kode_barang: "BRG-001",
      nama_barang: "Beras Ramos 5kg",
      kategori: "Sembako",
      satuan: "Karung",
      harga_beli: 62000,
      harga_jual: 70000,
      stok: 18,
      stok_minimum: 5,
      supplier: "Agen Beras Jaya",
      deskripsi: "Beras pulen kemasan 5 kilogram",
    },
    {
      kode_barang: "BRG-002",
      nama_barang: "Minyak Goreng Bimoli 1L",
      kategori: "Sembako",
      satuan: "Pouch",
      harga_beli: 15500,
      harga_jual: 18000,
      stok: 4, // menipis
      stok_minimum: 6,
      supplier: "Distributor Sembako Makmur",
      deskripsi: "Minyak goreng kelapa sawit kemasan 1 liter",
    },
    {
      kode_barang: "BRG-003",
      nama_barang: "Gula Pasir Gulaku 1kg",
      kategori: "Sembako",
      satuan: "Bungkus",
      harga_beli: 15000,
      harga_jual: 17500,
      stok: 22,
      stok_minimum: 8,
      supplier: "Distributor Sembako Makmur",
      deskripsi: "Gula pasir putih kemasan 1 kilogram",
    },
    {
      kode_barang: "BRG-004",
      nama_barang: "Telur Ayam Ras 1kg",
      kategori: "Sembako",
      satuan: "Kg",
      harga_beli: 25000,
      harga_jual: 28500,
      stok: 0, // habis
      stok_minimum: 5,
      supplier: "Peternakan Ayam Subur",
      deskripsi: "Telur ayam negeri segar per kilogram",
    },
    {
      kode_barang: "BRG-005",
      nama_barang: "Tepung Terigu Segitiga Biru 1kg",
      kategori: "Sembako",
      satuan: "Bungkus",
      harga_beli: 10500,
      harga_jual: 12500,
      stok: 12,
      stok_minimum: 5,
      supplier: "Agen Pangan Sari",
      deskripsi: "Tepung terigu serbaguna 1 kilogram",
    },
    {
      kode_barang: "BRG-006",
      nama_barang: "Indomie Goreng Original",
      kategori: "Makanan",
      satuan: "Bungkus",
      harga_beli: 2700,
      harga_jual: 3200,
      stok: 45,
      stok_minimum: 15,
      supplier: "Agen Indofood",
      deskripsi: "Mie instan goreng rasa original 85g",
    },
    {
      kode_barang: "BRG-007",
      nama_barang: "Mie Sedaap Soto",
      kategori: "Makanan",
      satuan: "Bungkus",
      harga_beli: 2600,
      harga_jual: 3000,
      stok: 8, // menipis
      stok_minimum: 10,
      supplier: "Grosir Pangan Kita",
      deskripsi: "Mie instan kuah rasa soto 75g",
    },
    {
      kode_barang: "BRG-008",
      nama_barang: "Biskuit Roma Kelapa 300g",
      kategori: "Makanan",
      satuan: "Bungkus",
      harga_beli: 8500,
      harga_jual: 10500,
      stok: 14,
      stok_minimum: 5,
      supplier: "Grosir Snack Maju",
      deskripsi: "Biskuit kelapa renyah kemasan 300 gram",
    },
    {
      kode_barang: "BRG-009",
      nama_barang: "Kerupuk Udang Finna 250g",
      kategori: "Makanan",
      satuan: "Bungkus",
      harga_beli: 7000,
      harga_jual: 9000,
      stok: 3, // menipis
      stok_minimum: 5,
      supplier: "Grosir Snack Maju",
      deskripsi: "Kerupuk udang siap goreng 250 gram",
    },
    {
      kode_barang: "BRG-010",
      nama_barang: "Aqua Air Mineral 600ml",
      kategori: "Minuman",
      satuan: "Botol",
      harga_beli: 2500,
      harga_jual: 3500,
      stok: 36,
      stok_minimum: 12,
      supplier: "Agen Minuman Segar",
      deskripsi: "Air mineral kemasan botol sedang 600ml",
    },
    {
      kode_barang: "BRG-011",
      nama_barang: "Teh Pucuk Harum 350ml",
      kategori: "Minuman",
      satuan: "Botol",
      harga_beli: 2800,
      harga_jual: 4000,
      stok: 20,
      stok_minimum: 8,
      supplier: "Agen Minuman Segar",
      deskripsi: "Minuman teh melati kemasan botol 350ml",
    },
    {
      kode_barang: "BRG-012",
      nama_barang: "Kopi Kapal Api Special Mix",
      kategori: "Minuman",
      satuan: "Renteng",
      harga_beli: 12000,
      harga_jual: 15000,
      stok: 5, // menipis (sama dengan batas minimum)
      stok_minimum: 5,
      supplier: "Distributor Kopi Nusantara",
      deskripsi: "Kopi instan sachet 1 renteng isi 10 bungkus",
    },
    {
      kode_barang: "BRG-013",
      nama_barang: "Sabun Mandi Lifebuoy Merah 70g",
      kategori: "Kebutuhan Rumah Tangga",
      satuan: "Pcs",
      harga_beli: 3200,
      harga_jual: 4500,
      stok: 25,
      stok_minimum: 6,
      supplier: "Grosir Harian Sejahtera",
      deskripsi: "Sabun batang antibakteri 70 gram",
    },
    {
      kode_barang: "BRG-014",
      nama_barang: "Deterjen Rinso Anti Noda 770g",
      kategori: "Kebutuhan Rumah Tangga",
      satuan: "Bungkus",
      harga_beli: 18500,
      harga_jual: 22000,
      stok: 4, // menipis
      stok_minimum: 5,
      supplier: "Grosir Harian Sejahtera",
      deskripsi: "Deterjen bubuk pencuci pakaian 770 gram",
    },
    {
      kode_barang: "BRG-015",
      nama_barang: "Gas Elpiji 3kg",
      kategori: "Lainnya",
      satuan: "Tabung",
      harga_beli: 18000,
      harga_jual: 21000,
      stok: 10,
      stok_minimum: 4,
      supplier: "Pangkalan Gas Harapan",
      deskripsi: "Tabung gas LPG subsidi 3 kilogram (isi ulang)",
    },
  ];

  for (const item of barangList) {
    const savedBarang = await prisma.barang.upsert({
      where: { kode_barang: item.kode_barang },
      update: {
        nama_barang: item.nama_barang,
        kategori_id: kategoriMap[item.kategori],
        satuan: item.satuan,
        harga_beli: item.harga_beli,
        harga_jual: item.harga_jual,
        stok: item.stok,
        stok_minimum: item.stok_minimum,
        supplier: item.supplier,
        deskripsi: item.deskripsi,
      },
      create: {
        kode_barang: item.kode_barang,
        nama_barang: item.nama_barang,
        kategori_id: kategoriMap[item.kategori],
        satuan: item.satuan,
        harga_beli: item.harga_beli,
        harga_jual: item.harga_jual,
        stok: item.stok,
        stok_minimum: item.stok_minimum,
        supplier: item.supplier,
        deskripsi: item.deskripsi,
      },
    });

    // Tambahkan riwayat stok awal jika belum ada riwayat untuk barang ini
    const existingRiwayat = await prisma.riwayatStok.count({
      where: { barang_id: savedBarang.id },
    });

    if (existingRiwayat === 0 && item.stok > 0) {
      await prisma.riwayatStok.create({
        data: {
          barang_id: savedBarang.id,
          user_id: admin.id,
          jenis: "MASUK",
          jumlah: item.stok,
          stok_sebelum: 0,
          stok_sesudah: item.stok,
          keterangan: "Stok awal inventaris toko",
        },
      });
    }
  }

  console.log("Seed selesai: 2 pengguna, 5 kategori, dan 15 barang berhasil disimpan.");
}

main()
  .catch((e) => {
    console.error("Gagal menjalankan seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
