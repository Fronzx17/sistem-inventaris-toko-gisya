# Sistem Informasi Inventaris Toko Gisya

Aplikasi web lokal (`localhost`) untuk pengelolaan persediaan barang warung kelontong **Toko Gisya**, dibangun berdasarkan Laporan Analisa dan Desain Perangkat Lunak (Bab 1–3). Aplikasi ini berfokus pada pengelolaan inventaris (stok masuk, barang keluar, pembaruan harga & margin otomatis, notifikasi stok menipis, serta laporan PDF) dan **bukan** sistem kasir/POS.

## Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript)
- **Styling**: Tailwind CSS
- **Database & ORM**: SQLite + Prisma 7 (`@prisma/adapter-libsql`)
- **Autentikasi**: Cookie JWT (`jose`) + Password Hashing (`bcryptjs`)
- **Ekspor PDF**: `jspdf` + `jspdf-autotable`

## Cara Instalasi

1. Pastikan **Node.js** (v20/v22+) dan **npm** sudah terinstal.
2. Instal seluruh dependensi:
   ```bash
   npm install
   ```
3. Buat file `.env` di root proyek (wajib dibuat setelah `git clone`):
   ```env
   DATABASE_URL="file:./dev.db"
   SESSION_SECRET="toko-gisya-inventaris-lokal-rahasia-2026"
   ```
4. Sinkronkan skema database dan jalankan seed data awal:
   ```bash
   npx prisma db push
   npx prisma generate
   npm run db:seed
   ```

## Cara Menjalankan

### Mode Pengembangan (Development)
```bash
npm run dev
```
Buka browser dan akses `http://localhost:3000`.

### Mode Produksi (Build & Start Lokal)
```bash
npm run build
npm run start
```

## Akun Default (Seed Data)

| Peran | Username | Password | Hak Akses |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Akses penuh: Dashboard, Kelola Barang & Stok, Kelola Kategori, Transaksi Barang Keluar, Ubah Harga, Notifikasi Stok, Laporan Inventaris, Logout |
| **Pemilik** | `pemilik` | `pemilik123` | Akses pemantauan: Halaman Utama & Laporan Inventaris (`/laporan`), Logout |

Seed data juga otomatis mengisi **5 kategori** (`Sembako`, `Makanan`, `Minuman`, `Kebutuhan Rumah Tangga`, `Lainnya`) dan **15 barang contoh** khas warung kelontong (termasuk barang stok menipis dan stok habis).

## Cara Reset Database

Jika ingin mengembalikan database ke kondisi awal (data seed default):

```bash
# Hapus file database lokal SQLite
rm -f dev.db

# Buat ulang tabel dari skema Prisma dan isi ulang seed data
npx prisma db push
npm run db:seed
```

Atau pada Windows PowerShell:
```powershell
Remove-Item -Force dev.db -ErrorAction SilentlyContinue
npx prisma db push
npm run db:seed
```
