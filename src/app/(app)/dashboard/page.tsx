"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Package,
  Boxes,
  AlertTriangle,
  XCircle,
  RefreshCw,
  ArrowUpFromLine,
  Tags,
  Bell,
  FileText,
  PlusCircle,
} from "lucide-react";
import { formatRupiah, type StatusStok } from "@/lib/inventory";
import { StatusBadge } from "@/components/StatusBadge";

interface DashboardRingkasan {
  totalJenisBarang: number;
  totalStok: number;
  jumlahMenipis: number;
  jumlahHabis: number;
}

interface DashboardItem {
  id: number;
  kode_barang: string;
  nama_barang: string;
  satuan: string;
  harga_beli: number;
  harga_jual: number;
  margin: number;
  stok: number;
  stok_minimum: number;
  status: StatusStok;
  kategori: {
    id: number;
    nama_kategori: string;
  };
}

export default function DashboardPage() {
  const [ringkasan, setRingkasan] = useState<DashboardRingkasan>({
    totalJenisBarang: 0,
    totalStok: 0,
    jumlahMenipis: 0,
    jumlahHabis: 0,
  });
  const [items, setItems] = useState<DashboardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const refreshDashboard = useCallback(() => {
    setLoading(true);
    setError("");
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/dashboard", { cache: "no-store" });
        if (!res.ok) {
          throw new Error("Gagal memuat data inventaris");
        }
        const json = await res.json();
        if (cancelled) return;
        setRingkasan(
          json.ringkasan ?? {
            totalJenisBarang: 0,
            totalStok: 0,
            jumlahMenipis: 0,
            jumlahHabis: 0,
          }
        );
        setItems(Array.isArray(json.items) ? json.items : []);
      } catch {
        if (!cancelled) {
          setError("Gagal memuat data inventaris");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Ringkasan kondisi persediaan dan daftar barang terkini Toko Gisya.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshDashboard}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2.5">
            <XCircle className="h-5 w-5 shrink-0 text-red-600" />
            <span className="font-medium">{error}</span>
          </div>
          <button
            type="button"
            onClick={refreshDashboard}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      )}

      {/* Kartu Ringkasan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Total Jenis Barang
            </p>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <Package className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {ringkasan.totalJenisBarang}
          </p>
          <p className="mt-1 text-xs text-slate-500">Item terdaftar di sistem</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Total Stok Keseluruhan
            </p>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <Boxes className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {ringkasan.totalStok}
          </p>
          <p className="mt-1 text-xs text-slate-500">Total unit seluruh barang</p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Barang Stok Menipis
            </p>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-amber-700">
            {ringkasan.jumlahMenipis}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Stok &le; batas minimum
          </p>
        </div>

        <div className="rounded-xl border border-red-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Barang Stok Habis
            </p>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-700">
              <XCircle className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-red-700">
            {ringkasan.jumlahHabis}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Stok bernilai 0 (perlu restock)
          </p>
        </div>
      </div>

      {/* Tombol Pintasan Menu Operasional */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-semibold text-slate-800">
          Pintasan Menu Operasional
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <Link
            href="/barang"
            className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-sm font-medium text-emerald-800 hover:bg-emerald-100 transition-colors"
          >
            <PlusCircle className="h-4 w-4 shrink-0" />
            <span>Kelola Barang &amp; Stok</span>
          </Link>
          <Link
            href="/barang-keluar"
            className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <ArrowUpFromLine className="h-4 w-4 shrink-0 text-slate-600" />
            <span>Barang Keluar</span>
          </Link>
          <Link
            href="/ubah-harga"
            className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <Tags className="h-4 w-4 shrink-0 text-slate-600" />
            <span>Ubah Harga</span>
          </Link>
          <Link
            href="/notifikasi"
            className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <Bell className="h-4 w-4 shrink-0 text-slate-600" />
            <span>Notifikasi Stok</span>
          </Link>
          <Link
            href="/laporan"
            className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <FileText className="h-4 w-4 shrink-0 text-slate-600" />
            <span>Buat Laporan</span>
          </Link>
        </div>
      </div>

      {/* Tabel Daftar Barang Terkini */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Daftar Barang Terkini
            </h2>
            <p className="text-xs text-slate-500">
              Menampilkan status ketersediaan stok seluruh barang
            </p>
          </div>
          <Link
            href="/barang"
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Kelola Semua &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Memuat data inventaris...
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada data barang tersimpan
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Kode</th>
                  <th className="px-4 py-3 font-semibold">Nama Barang</th>
                  <th className="px-4 py-3 font-semibold">Kategori</th>
                  <th className="px-4 py-3 font-semibold text-right">
                    Harga Beli
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">
                    Harga Jual
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">Margin</th>
                  <th className="px-4 py-3 font-semibold text-center">Stok</th>
                  <th className="px-4 py-3 font-semibold text-center">
                    Batas Min
                  </th>
                  <th className="px-4 py-3 font-semibold text-center">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                      {item.kode_barang}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {item.nama_barang}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {item.kategori?.nama_kategori ?? "-"}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700 whitespace-nowrap">
                      {formatRupiah(item.harga_beli)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700 whitespace-nowrap">
                      {formatRupiah(item.harga_jual)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-medium whitespace-nowrap ${
                        item.margin < 0 ? "text-red-600" : "text-emerald-700"
                      }`}
                    >
                      {formatRupiah(item.margin)}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-slate-900 whitespace-nowrap">
                      {item.stok} {item.satuan}
                    </td>
                    <td className="px-4 py-3 text-center text-slate-600 whitespace-nowrap">
                      {item.stok_minimum}
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <StatusBadge status={item.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
